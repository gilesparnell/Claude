---
name: resume
title: Resume — Load Context Before Continuing
scope: global
category: workflow
icon: 📍
version: 2.0
triggers:
  - continue
  - resume
  - where were we
  - catch me up
  - what's the latest
description: Load context before resuming work — read the folder's notes, recent plans and recent changes, summarise in three bullets, then ask which thread to pick up. Triggers on 'continue', 'resume', 'where were we', 'catch me up', 'what's the latest', 'what were we doing'. Use at the start of any session with no clear goal stated. Do NOT start work before the user confirms a thread.
---

# /resume — catch up before continuing

Each Claude session starts with no memory of the last one. This skill rebuilds the picture from the files in the working folder, then stops and asks, so Claude never guesses at what to do next.

## Procedure

1. **Read the notes.** Look for a `CLAUDE.md`, a `README`, and anything named like `notes`, `handoff`, `todo` or `plan` in the working folder (and `docs/` if it exists). Read the most recent ones. If a note is more than two weeks old, say so rather than trusting it.

2. **See what changed recently.** List the files modified in the last few days. If the folder is a git repo, also run `git log --oneline -15`.

3. **Summarise in three bullets:**
   - **What this folder is for**: the goal or plan, in one line.
   - **What happened last**: the most recent piece of work, from the notes and changed files.
   - **What looks next**: the most likely next step, as a concrete task.

4. **Ask which thread to pick up.** Example: "Which of these should I continue, or is there something new?"

5. **Do not start work** until the user answers.

## Fallbacks

- **No notes at all:** say so, summarise from file names and dates alone, and offer to start a short `notes.md` so the next catch-up is easier.
- **Empty folder:** say "nothing here to resume yet" and ask what the goal is.

## Rules

- Never infer work from thin signals. A half-finished file is something to mention, not something to finish unasked.
- The summary is read-only. Nothing gets edited before the user replies.
- Three bullets. A longer summary means the skill is doing too much.

## Why this skill exists

Starting a session with "continue" and no context leads Claude to guess, and a confident guess at the wrong task wastes the session. Reading first and asking at the end fixes that.
