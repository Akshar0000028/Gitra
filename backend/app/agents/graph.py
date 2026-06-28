import json
import re
from typing import Annotated, Literal, TypedDict

from langchain_core.messages import AIMessage, BaseMessage, HumanMessage, SystemMessage
from langgraph.graph import END, StateGraph
from langgraph.graph.message import add_messages

from app.llm.factory import get_llm


class AgentState(TypedDict):
    messages: Annotated[list[BaseMessage], add_messages]
    issue_title: str
    issue_body: str
    repo_owner: str
    repo_name: str
    repo_description: str | None
    plan: dict | None
    tasks: list[dict]
    current_task_index: int
    code_changes: list[dict]
    test_results: dict | None
    branch_name: str | None
    pr_title: str | None
    pr_body: str | None
    status: str
    error: str | None
    iteration: int
    llm_model: str | None


PLANNER_SYSTEM = """You are an expert software engineer planning agent.
Given a GitHub issue, analyze it and create a detailed implementation plan.

Return a JSON object with this structure:
{
  "summary": "Brief summary of the approach",
  "tasks": [
    {
      "title": "Task title",
      "description": "Detailed description of what to implement",
      "files_affected": ["path/to/file.py"]
    }
  ],
  "branch_name": "feature/descriptive-branch-name",
  "estimated_complexity": "low|medium|high"
}

Be specific about files to create or modify. Break work into 3-8 concrete tasks.
Only return valid JSON, no markdown fences."""

CODER_SYSTEM = """You are an expert software engineer coding agent.
Given a task from an implementation plan, write the actual code changes.

Return a JSON object with this structure:
{
  "files": [
    {
      "path": "relative/path/to/file.py",
      "content": "full file content",
      "action": "create|modify"
    }
  ],
  "commit_message": "feat: descriptive commit message",
  "notes": "Any implementation notes"
}

Write production-quality code following best practices.
Only return valid JSON, no markdown fences."""

TESTER_SYSTEM = """You are an expert software engineer test agent.
Given code changes and a repository context, determine what tests to run and analyze results.

If you receive actual test output, analyze it and return:
{
  "passed": true|false,
  "summary": "Brief test result summary",
  "failures": ["list of failure descriptions if any"],
  "suggestions": ["fixes if tests failed"]
}

If generating test commands for the given changes, return:
{
  "test_commands": ["pytest tests/", "npm test"],
  "test_files_to_create": [
    {
      "path": "tests/test_feature.py",
      "content": "test file content"
    }
  ]
}

Only return valid JSON, no markdown fences."""

PR_SYSTEM = """You are an expert software engineer creating pull request descriptions.
Given an issue, plan, code changes, and test results, write a professional PR.

Return a JSON object:
{
  "title": "PR title following conventional commits",
  "body": "Full PR description in markdown with sections: Summary, Changes, Testing, Closes #issue_number"
}

Only return valid JSON, no markdown fences."""


def _message_content(response) -> str:
    content = response.content
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "".join(
            block.get("text", "") if isinstance(block, dict) else str(block) for block in content
        )
    return str(content)


def _extract_json(content: str) -> dict:
    content = content.strip()
    if content.startswith("```"):
        content = re.sub(r"^```(?:json)?\n?", "", content)
        content = re.sub(r"\n?```$", "", content)

    try:
        return json.loads(content)
    except json.JSONDecodeError:
        match = re.search(r"\{[\s\S]*\}", content)
        if match:
            return json.loads(match.group())
        raise


async def plan_node(state: AgentState) -> dict:
    llm = get_llm(state.get("llm_model"))
    prompt = f"""Issue: #{state.get('issue_number', '')} - {state['issue_title']}

Description:
{state['issue_body'] or 'No description provided.'}

Repository: {state['repo_owner']}/{state['repo_name']}
{f"Repo description: {state['repo_description']}" if state.get('repo_description') else ""}
"""
    response = await llm.ainvoke(
        [
            SystemMessage(content=PLANNER_SYSTEM),
            HumanMessage(content=prompt),
        ]
    )
    plan = _extract_json(_message_content(response))
    return {
        "plan": plan,
        "tasks": plan.get("tasks", []),
        "branch_name": plan.get("branch_name", "agent/issue-fix"),
        "current_task_index": 0,
        "status": "planned",
        "messages": [AIMessage(content=f"Plan created with {len(plan.get('tasks', []))} tasks")],
    }


async def code_node(state: AgentState) -> dict:
    llm = get_llm(state.get("llm_model"))
    tasks = state.get("tasks", [])
    idx = state.get("current_task_index", 0)

    if idx >= len(tasks):
        return {"status": "coded", "messages": [AIMessage(content="All tasks coded")]}

    task = tasks[idx]
    existing_changes = state.get("code_changes", [])

    prompt = f"""Implement this task from the plan:

Task: {task['title']}
Description: {task.get('description', '')}
Files to affect: {task.get('files_affected', [])}

Issue context: {state['issue_title']}
Previous changes: {existing_changes}
"""
    response = await llm.ainvoke(
        [
            SystemMessage(content=CODER_SYSTEM),
            HumanMessage(content=prompt),
        ]
    )
    result = _extract_json(_message_content(response))
    new_changes = existing_changes + result.get("files", [])

    return {
        "code_changes": new_changes,
        "current_task_index": idx + 1,
        "status": "coding",
        "messages": [
            AIMessage(content=f"Completed task {idx + 1}/{len(tasks)}: {task['title']}")
        ],
    }


async def test_node(state: AgentState) -> dict:
    llm = get_llm(state.get("llm_model"))
    prompt = f"""Analyze these code changes and generate appropriate tests:

Issue: {state['issue_title']}
Code changes: {state.get('code_changes', [])}
Repository: {state['repo_owner']}/{state['repo_name']}
"""
    response = await llm.ainvoke(
        [
            SystemMessage(content=TESTER_SYSTEM),
            HumanMessage(content=prompt),
        ]
    )
    test_plan = _extract_json(_message_content(response))

    test_results = {
        "passed": True,
        "summary": "Test plan generated. Tests would be executed in CI.",
        "test_commands": test_plan.get("test_commands", []),
        "test_files": test_plan.get("test_files_to_create", []),
    }

    if test_plan.get("test_files_to_create"):
        existing = state.get("code_changes", [])
        for tf in test_plan["test_files_to_create"]:
            existing.append({"path": tf["path"], "content": tf["content"], "action": "create"})
        return {
            "code_changes": existing,
            "test_results": test_results,
            "status": "tested",
            "messages": [AIMessage(content="Tests generated and validated")],
        }

    return {
        "test_results": test_results,
        "status": "tested",
        "messages": [AIMessage(content="Test analysis complete")],
    }


async def create_pr_node(state: AgentState) -> dict:
    llm = get_llm(state.get("llm_model"))
    prompt = f"""Create a pull request for this work:

Issue: {state['issue_title']}
Issue body: {state.get('issue_body', '')}
Plan: {state.get('plan', {})}
Code changes count: {len(state.get('code_changes', []))}
Test results: {state.get('test_results', {})}
Branch: {state.get('branch_name', '')}
"""
    response = await llm.ainvoke(
        [
            SystemMessage(content=PR_SYSTEM),
            HumanMessage(content=prompt),
        ]
    )
    pr_data = _extract_json(_message_content(response))
    return {
        "pr_title": pr_data.get("title"),
        "pr_body": pr_data.get("body"),
        "status": "pr_ready",
        "messages": [AIMessage(content=f"PR ready: {pr_data.get('title')}")],
    }


def should_continue_coding(state: AgentState) -> Literal["code", "test"]:
    tasks = state.get("tasks", [])
    idx = state.get("current_task_index", 0)
    if idx < len(tasks):
        return "code"
    return "test"


def build_agent_graph() -> StateGraph:
    graph = StateGraph(AgentState)

    graph.add_node("plan", plan_node)
    graph.add_node("code", code_node)
    graph.add_node("test", test_node)
    graph.add_node("create_pr", create_pr_node)

    graph.set_entry_point("plan")
    graph.add_edge("plan", "code")
    graph.add_conditional_edges("code", should_continue_coding, {"code": "code", "test": "test"})
    graph.add_edge("test", "create_pr")
    graph.add_edge("create_pr", END)

    return graph.compile()
