# How the Team Monitor numbers are measured

This guide explains every score on the dashboard: what goes in, the rule, and what comes out. There is no code here, only diagrams and tables.

**[▶ Try the live demo](https://nourhanshaaban233-hub.github.io/team-monitor-dashboard/prototype/)** · [Back to the project](README.md)

[The big picture](#1-the-big-picture) · [What the team is scored on](#2-what-the-team-is-scored-on) · [How each score is calculated](#3-how-each-score-is-calculated) · [One person's week as an example](#4-one-persons-week-as-an-example) · [Status of a person](#5-the-status-of-a-person) · [Sprint plan](#6-the-sprint-plan) · [Stage gates](#7-stage-gates) · [Quarter view](#8-the-quarter-view) · [Functions](#9-calculations-and-functions) · [Limits](#10-limits)

---

## 1. The big picture

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    S0["<b>Input</b><br/>People · sprints<br/>Tasks · hours<br/>Saved entries"]
    S1["<b>Filter</b><br/>Period, group<br/>and person"]
    S2["<b>Rules</b><br/>Working days<br/>8 h, 4 h, 2 days<br/>5 task checks"]
    S3["<b>Calculate</b><br/>17 calculations<br/>one row per person<br/>then the team"]
    S4["<b>Output</b><br/>8 screens<br/>Excel report"]
    S0 --> S1 --> S2 --> S3 --> S4
    classDef k0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class S0 k0
    classDef k1 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class S1 k1
    classDef k2 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class S3 k2
    classDef k3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class S2 k3
    classDef k4 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class S4 k4
```

**The five data sets**

| Data set | One row is | What the rules read from it |
|---|---|---|
| **People** | One team member | Name, group, days off |
| **Sprints** | One sprint | First day and last day |
| **Tasks** | One task | Due date, state, estimate, description, activity, milestone, sprint, quality rating, evidence link |
| **Hours** | Hours of one person on one task on one day | Date, hours, activity, project |
| **Logging** | One time that somebody saved hours | Day of the work, day it was saved, delay in days, type of entry |


**Rules that are the same everywhere**

| Rule | Value |
|---|---|
| Working days | Sunday to Thursday. A personal day off is not counted |
| Full day (the baseline) | 8 hours |
| Lowest accepted day | 4 hours |
| Long day | More than 12 hours |
| Logged late | Saved more than 2 days after the work |
| Start of monitoring | 4 October 2026. Earlier days are not judged |
| Today | A switch above the charts decides if today is counted |
| Comparison | The previous period, with the same number of days passed. Four days are compared with four days, not with a full sprint |


## 2. What the team is scored on

There is **no single total score**. The team has four main scores, shown as rings, and more figures that explain them.

| Score | Question it answers | Calculation | 🟢 Good | 🟠 Watch | 🔴 Act |
|---|---|---|---|---|---|
| **Hours against the baseline** | Did we log a full week? | Hours on working days ÷ (8 × working days) | 100% or more | Below 100% | - |
| **Days at 4 hours or more** | Is every day logged? | (Days − days below 4 h) ÷ days | 95% or more | 80 to 94% | Below 80% |
| **Logged on time** | Are hours saved while they are fresh? | (Hours − hours saved late) ÷ hours | 90% or more | 75 to 89% | Below 75% |
| **Task data quality** | Are the tasks filled in well? | 100 − missing checks ÷ (5 × tasks) × 100 | 90% or more | 75 to 89% | Below 75% |


**The figures that explain them**

| Figure | How it is measured |
|---|---|
| Difference from the baseline | Hours on working days − (8 × working days) |
| Average hours a day | Hours on working days ÷ working days |
| Weekend hours | Hours on Friday, Saturday and days off. Shown alone, never added to the baseline score |
| Days below 4 hours | Number of days, and how many people they belong to |
| Long days | Days with more than 12 hours |
| Tasks done | Tasks done ÷ tasks due in the period |
| Overdue open tasks | Tasks not done with a due date before today, from any sprint since 1 July 2026 |
| Quality of work | Average of the reviewer's rating, 0 to 10. Only rated tasks count. Below 6 is low. The share of rated tasks is shown next to it |
| Average delay | Average days between the work and the save |
| Meetings | Meeting hours ÷ all hours |
| Leave | Hours logged as leave |


## 3. How each score is calculated

### Hours against the baseline

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    S0["<b>Input</b><br/>Hours of the person<br/>Days off"]
    S1["<b>Keep</b><br/>Sunday to Thursday<br/>without days off"]
    S2["<b>Add up</b><br/>Hours logged<br/>8 × working days"]
    S3["<b>Divide</b><br/>Hours ÷ baseline"]
    S4["<b>Output</b><br/>Percentage and<br/>hours above or below"]
    S0 --> S1 --> S2 --> S3 --> S4
    classDef k0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class S0 k0
    classDef k1 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class S1 k1
    classDef k2 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class S2 k2
    classDef k3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class S3 k3
    classDef k4 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class S4 k4
```

### Days at 4 hours or more

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    S0["<b>Input</b><br/>Hours of each day"]
    S1["<b>Keep</b><br/>Working days since<br/>4 October 2026"]
    S2["<b>Check each day</b><br/>Less than 4 h<br/>counts as a miss"]
    S3["<b>Divide</b><br/>Good days ÷ all days"]
    S4["<b>Output</b><br/>Percentage and<br/>number of misses"]
    S0 --> S1 --> S2 --> S3 --> S4
    classDef k0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class S0 k0
    classDef k1 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class S1 k1
    classDef k2 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class S3 k2
    classDef k3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class S2 k3
    classDef k4 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class S4 k4
```

The same check gives the colour of each day on the calendar:

| Hours in the day | Colour | Meaning |
|---|---|---|
| Less than 4 | 🔴 Red | Hours are missing |
| 4 to less than 8 | 🟠 Amber | Accepted, but not a full day |
| 8 to 12 | 🟢 Green | A full day |
| More than 12 | 🟣 Purple | Too long: check the entry or the workload |


### Logged on time

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    S0["<b>Input</b><br/>Saved entries"]
    S1["<b>Leave out</b><br/>Corrections and<br/>entries of 0 hours"]
    S2["<b>Compare</b><br/>Day saved −<br/>day of the work"]
    S3["<b>Split</b><br/>Up to 2 days: on time<br/>More than 2: late"]
    S4["<b>Output</b><br/>On-time hours<br/>÷ all hours"]
    S0 --> S1 --> S2 --> S3 --> S4
    classDef k0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class S0 k0
    classDef k1 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class S1 k1
    classDef k2 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class S3 k2
    classDef k3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class S2 k3
    classDef k4 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class S4 k4
```

The delay is also shown in five groups: same day, 1 day, 2 days, 3 to 5 days, 6 days or more.

Three kinds of entry go to the list **Entries to check**: hours that were removed, hours for a day in the future, and hours logged late.


### Task data quality

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    S0["<b>Input</b><br/>Tasks due<br/>in the period"]
    S1["<b>Five checks</b><br/>Description · estimate<br/>Activity · milestone<br/>Right sprint"]
    S2["<b>Count</b><br/>Checks that are<br/>missing"]
    S3["<b>Divide</b><br/>Missing ÷<br/>(5 × tasks)"]
    S4["<b>Output</b><br/>100 minus<br/>the result"]
    S0 --> S1 --> S2 --> S3 --> S4
    classDef k0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class S0 k0
    classDef k2 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class S2,S3 k2
    classDef k3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class S1 k3
    classDef k4 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class S4 k4
```

*Right sprint* means that the task sits in the sprint of its due date.


### Quality of work

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    S0["<b>Input</b><br/>Tasks due in<br/>the period"]
    S1["<b>Keep</b><br/>Tasks with<br/>a rating"]
    S2["<b>Average</b><br/>Ratings<br/>0 to 10"]
    S3["<b>Output</b><br/>Average, and the<br/>share that was rated"]
    S0 --> S1 --> S2 --> S3
    classDef k0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class S0 k0
    classDef k1 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class S1 k1
    classDef k2 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class S2 k2
    classDef k4 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class S3 k4
```

### From one person to the team

The team score is **not** the average of the people's percentages. All hours are added first, then divided once. A person with 1 day does not weigh the same as a person with 10 days.

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    S0["<b>Each person</b><br/>Hours, days, tasks<br/>late hours, misses"]
    S1["<b>Add</b><br/>All people in<br/>the chosen group"]
    S2["<b>Divide once</b><br/>Total ÷ total"]
    S3["<b>Team score</b><br/>With the change from<br/>the previous period"]
    S0 --> S1 --> S2 --> S3
    classDef k2 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class S0,S1 k2
    classDef k3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class S2 k3
    classDef k4 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class S3 k4
```

## 4. One person's week as an example

These numbers are made up. They were run through the real rules of the dashboard to check the results.

|  | Sun | Mon | Tue | Wed | Thu | Total |
|---|---|---|---|---|---|---|
| **Hours** | 9 | 8 | 3 | 7 | 8 | **35** |
| **Saved after** | Same day | Same day | 4 days | Same day | Same day |  |
| **Colour** | 🟢 | 🟢 | 🔴 | 🟠 | 🟢 |  |


The person also had 4 tasks due. Three are done, with ratings 8, 9 and 7. One task has no description and one has no estimate. The open task is past its due date.

| Score | Calculation | Result |
|---|---|---|
| Hours against the baseline | 35 ÷ (8 × 5) = 35 ÷ 40 | **88%**, 5 hours below |
| Days at 4 hours or more | (5 − 1) ÷ 5 | **80%** |
| Logged on time | (35 − 3) ÷ 35 | **91%** |
| Average delay | (0 + 0 + 4 + 0 + 0) ÷ 5 | **0.8 days** |
| Task data quality | 100 − 2 ÷ (5 × 4) × 100 | **90%** |
| Quality of work | (8 + 9 + 7) ÷ 3 | **8.0**, with 3 of 4 tasks rated |
| Tasks done | 3 ÷ 4 | **75%** |
| Overdue | The open task | **1** |
| Status | Tuesday is below 4 hours | 🔴 **1 day below 4 h** |


## 5. The status of a person

The rules are checked from top to bottom. The first one that is true gives the status, so the most urgent problem is always shown.

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart TB
    A["<b>Any working day yet?</b><br/>"]
    B["<b>Any day below 4 hours?</b><br/>"]
    D["<b>Hours removed, future dates,</b><br/>or less than 80% on time?"]
    E["<b>Overdue tasks, or task</b><br/>data quality below 80%?"]
    X["<b>No working day yet</b><br/>"]
    R["<b>🔴 Days below 4 h</b><br/>"]
    W["<b>🟠 Check logging</b><br/>"]
    T["<b>🟠 Overdue tasks</b><br/>or task data gaps"]
    O["<b>🟢 On track</b><br/>"]
    A -->|No| X
    A -->|Yes| B
    B -->|Yes| R
    B -->|No| D
    D -->|Yes| W
    D -->|No| E
    E -->|Yes| T
    E -->|No| O
    classDef k0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class A k0
    classDef k1 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class X,R,W,T k1
    classDef k3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class B,D,E k3
    classDef k4 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class O k4
```

## 6. The sprint plan

This part asks two questions: was the week planned on Sunday, and was new work added to the plan every day?

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    S0["<b>Input</b><br/>Tasks of the sprint<br/>with their estimate"]
    S1["<b>Sunday plan</b><br/>Tasks made by<br/>the end of Sunday"]
    S2["<b>Compare</b><br/>Estimate ÷<br/>(5 h × working days)"]
    S3["<b>Output</b><br/>Plan coverage %"]
    S0 --> S1 --> S2 --> S3
    classDef k0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class S0 k0
    classDef k2 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class S2 k2
    classDef k3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class S1 k3
    classDef k4 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class S3 k4
```

| Estimated hours added on a day | Colour |
|---|---|
| 3 hours or more | 🟢 Green |
| 1.5 to less than 3 hours | 🟠 Amber |
| Less than 1.5 hours | 🔴 Red |
| Day off, or a day that has not come yet | Not judged |


On Sunday, only the hours **above** the weekly plan count as added. This way the same hours are not counted twice.


## 7. Stage gates

Each project should pass seven stages. The dashboard finds the stage of every task and shows where a project skipped a step.

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    S0["<b>Input</b><br/>Tasks of<br/>each project"]
    S1["<b>Find the stage</b><br/>From the phase, or from<br/>words in the title"]
    S2["<b>Check</b><br/>Late? Skipped?<br/>Evidence link?"]
    S3["<b>Table</b><br/>Projects × 7 stages"]
    S4["<b>Output</b><br/>Projects with most<br/>gaps first"]
    S0 --> S1 --> S2 --> S3 --> S4
    classDef k0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class S0 k0
    classDef k2 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class S1,S3 k2
    classDef k3 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    class S2 k3
    classDef k4 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class S4 k4
```

**Stages:** Requirements → Design → Build → Test → User acceptance → Release → Operation and feedback

| Result | When |
|---|---|
| 🟢 **OK** | All tasks of the stage are done, with evidence where it is needed |
| 🟠 **Partial** | Some tasks are still open, or a done task has no evidence link |
| 🔴 **Gap** | A task is late, or one of the first four stages is empty while a later stage has already started |
| ⚪ **No data** | No tasks in this stage, and no later stage has started |


The evidence link is asked only for tasks closed from 1 November 2026, and never for meetings or leave.


## 8. The quarter view

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    S0["<b>Input</b><br/>Hours, tasks and<br/>entries of the quarter"]
    S1["<b>Same days</b><br/>Previous quarter, cut at<br/>the same day number"]
    S2["<b>Calculate</b><br/>Same scores, plus<br/>hours by month"]
    S3["<b>Output</b><br/>Change % and<br/>main project"]
    S0 --> S1 --> S2 --> S3
    classDef k0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class S0 k0
    classDef k1 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class S1 k1
    classDef k2 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class S2 k2
    classDef k4 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class S3 k4
```

**Change** = (hours now − hours before) ÷ hours before. **Main project** = the project with the most hours of that person.

## 9. Calculations and functions

Every number comes from one of 17 calculations. A calculation runs once when a filter changes. All charts that need it read the same result, so two charts can never show different numbers.

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    S0["<b>Filter changes</b><br/>Period, group<br/>person, status"]
    S1["<b>Clear</b><br/>Old results<br/>are removed"]
    S2["<b>Calculate once</b><br/>Each result is<br/>kept in memory"]
    S3["<b>Draw</b><br/>Cards, tables<br/>and charts"]
    S0 --> S1 --> S2 --> S3
    classDef k0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class S0 k0
    classDef k1 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class S1 k1
    classDef k2 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class S2 k2
    classDef k4 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class S3 k4
```

| Calculation | Input | Output | Screen |
|---|---|---|---|
| People in the period | All five data sets | One row of scores for each person | Overview, Work & quality |
| Team totals | All five data sets | Team scores, now and before | Overview |
| Hours by person and day | Hours, people, sprints | Calendar with colours | Hours |
| Hours by person and week | Hours, people, sprints | Weekly total and daily average | Hours |
| Hours by activity | Hours, people, sprints | Hours by type of work | Activity & projects |
| Hours by project | Hours, people, sprints | Hours, people and tasks of each project | Activity & projects |
| Logging delay | Logging, people, sprints | Five delay groups | Logging |
| Entries to check | Logging, people, sprints | Removed, future and late entries | Logging |
| Sprint plan | Tasks, people, sprints, hours | Plan % and hours added each day | Overview |
| Task list | Tasks, people, sprints | Tasks with their missing checks | Tasks |
| Overdue tasks | Tasks, people | Days late, oldest first | Work & quality |
| Quarter: person, totals, months | All five data sets | Three tables for the quarter | Quarterly |
| Stage gates: table, summary, issues | Tasks, people | Result of each stage, and what is wrong | Stage gates |


**Libraries and functions**

| Library | Functions | Used here for |
|---|---|---|
| D3.js | `sum` `mean` `min` `max` | Totals, averages, first and last value |
| D3.js | `rollup` `group` | Group the hours by person, day, activity or project |
| D3.js | `scaleLinear` `scaleBand` `scalePoint` | Turn hours into positions and lengths on a chart |
| D3.js | `axisBottom` `axisLeft` `line` `area` `stack` | Draw axes, trend lines and stacked bars |
| D3.js | `format` `utcFormat` | Show numbers and dates in one style |
| JavaScript | `filter` `map` `sort` `find` | Choose, change and order rows |
| JavaScript | `Date.UTC` | Work with dates without time-zone errors |
| Browser | `ResizeObserver` | Draw a chart again when its width changes |
| Browser | `Blob` | Build the Excel file on the page, with no server |


**The Excel report**

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    S0["<b>Same results</b><br/>as on the screen"]
    S1["<b>Sheets</b><br/>Summary · Scorecard<br/>Next focus · All tasks<br/>One for each person<br/>Logging checks"]
    S2["<b>Style</b><br/>Header row, filters<br/>frozen first row"]
    S3["<b>Download</b><br/>One .xlsx file"]
    S0 --> S1 --> S2 --> S3
    classDef k0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    class S0 k0
    classDef k1 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class S2 k1
    classDef k2 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    class S1 k2
    classDef k4 fill:#E2F4D8,stroke:#4C8A2B,stroke-width:1.5px,color:#24451A
    class S3 k4
```

## 10. Limits

- The scores show how work is **planned and logged**. They do not show how hard a task was or how good a person is.
- Quality of work depends on the reviewer. Look at the share of rated tasks before you compare people.
- A task without an estimate counts as 0 hours in the sprint plan.
- The stage of a task can be wrong if the title or phase is not clear.
- The demo uses made-up people, tasks and hours.

---
[Back to the project](README.md)
