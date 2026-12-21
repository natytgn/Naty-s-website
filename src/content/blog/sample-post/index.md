---
title: "[TODO] Sample post: replace or delete me"
description: A placeholder post that shows how headings, lists, quotes and highlighted code look.
pubDate: 2026-12-21
tags: [sample]
---

[TODO] This is a sample post so you can see the reading layout. Delete it once you publish your first real post.

## A heading

Short paragraphs read best. Lists work too:

- one point
- another point

> A quote looks like this.

## Code

```python
from inspect_ai import Task, task
from inspect_ai.dataset import Sample
from inspect_ai.scorer import match
from inspect_ai.solver import generate

@task
def hello():
    return Task(
        dataset=[Sample(input="Reply with: hello", target="hello")],
        solver=generate(),
        scorer=match(),
    )
```

```yaml
# A CI step, for example
- name: Scan dependencies
  run: npm audit --audit-level=high
```

Inline `code` looks like this.
