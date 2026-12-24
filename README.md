# 📊 Team Monitor Dashboard

<p align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/overview-dark.svg">
  <img src="assets/overview-light.svg" width="480" alt="Hours, tasks and project stages of one team on one page. In the sample sprint the team logged 97% of its 8-hour baseline, 94% of days reached 4 hours, and 87% of hours were logged on time. 8 screens and 1 click for the Excel report.">
</picture>
</p>

One page that shows a team's hours, tasks, planning and project stages, using the data the team already keeps in Azure DevOps.

- **Problem:** Hours and tasks are in Azure DevOps, but it takes many screens to see who needs help, what is late, and which project skipped a step.
- **What I did:** Designed the page and its rules: hours against a daily baseline, sprint planning checks, task data quality, and a stage check for each project.
- **Result:** The first screen says how the sprint is going and who needs attention. The weekly or monthly Excel report is one click.

**[▶ Try the live demo](https://nourhanshaaban233-hub.github.io/team-monitor-dashboard/prototype/)** · **[Guided tour](https://nourhanshaaban233-hub.github.io/team-monitor-dashboard/prototype/?tour)** · [What it is connected to](#what-it-is-connected-to) · [See the code](#the-code)

*Azure DevOps, JavaScript, D3.js, HTML and CSS, Excel*

> **Work project.** The design and the rules are real. The people, projects, tasks and hours in the demo are made up by code, and company data is not published.

---

## The page

<p align="center">
  <a href="https://nourhanshaaban233-hub.github.io/team-monitor-dashboard/prototype/#overview"><img src="assets/page-overview.png" width="49%" alt="Overview: the share of baseline hours, three health rings, eight key figures"></a>
  <a href="https://nourhanshaaban233-hub.github.io/team-monitor-dashboard/prototype/#hours"><img src="assets/page-hours.png" width="49%" alt="Hours per person and day in colours, with averages and a weekly trend"></a>
</p>
<p align="center">
  <a href="https://nourhanshaaban233-hub.github.io/team-monitor-dashboard/prototype/#stages"><img src="assets/page-stages.png" width="49%" alt="Stage gates: every project checked from requirements to operation"></a>
  <a href="https://nourhanshaaban233-hub.github.io/team-monitor-dashboard/prototype/#quarterly"><img src="assets/page-quarter.png" width="49%" alt="Quarterly view with hours per person by month, compared with the quarter before"></a>
</p>

In the demo, choose a period, a group or a person at the top and every figure follows. Click a person's card to see only that person, or a red cell in **Stage gates** to list the tasks behind it.

## What it is connected to

```mermaid
%%{init: {'theme':'base','flowchart':{'curve':'basis','htmlLabels':true},'themeVariables':{'fontFamily':'Segoe UI, Inter, Helvetica, Arial, sans-serif','fontSize':'14px','primaryColor':'#D7F2EE','primaryBorderColor':'#0A7D70','primaryTextColor':'#053B35','secondaryColor':'#E4E1FA','secondaryBorderColor':'#5A48C2','secondaryTextColor':'#2A1F72','tertiaryColor':'#FDF1D2','tertiaryBorderColor':'#C98A0B','tertiaryTextColor':'#5C3E00','lineColor':'#7A8BA0','clusterBkg':'#F4F7FB','clusterBorder':'#B8C4D6','edgeLabelBackground':'#FFFFFF','actorBkg':'#D7F2EE','actorBorder':'#0A7D70','actorTextColor':'#053B35','signalColor':'#5A6B80','noteBkgColor':'#FDF1D2','noteBorderColor':'#C98A0B','labelBoxBkgColor':'#E4E1FA','cScale0':'#0A7D70','cScale1':'#5A48C2','cScale2':'#E07A5F','cScale3':'#2C62A0','cScale4':'#C98A0B','cScale5':'#C2477D','cScale6':'#4C8A2B','cScale7':'#0E9AA7','cScaleLabel0':'#ffffff','cScaleLabel1':'#ffffff','cScaleLabel2':'#ffffff','cScaleLabel3':'#ffffff','cScaleLabel4':'#ffffff','cScaleLabel5':'#ffffff','cScaleLabel6':'#ffffff','cScaleLabel7':'#ffffff'}}}%%
flowchart LR
    subgraph ADO[Azure DevOps]
        T[Tasks and projects]
        W[Hours history<br/>of each task]
        C[Sprints and<br/>days off]
    end
    ADO -->|export| D[(5 data sets)]
    D --> R{{Rules<br/>17 calculations}}
    F[Filters<br/>period, group, person] --> R
    R --> P[Dashboard<br/>8 screens]
    R --> X[Excel report<br/>weekly or monthly]
    classDef c0 fill:#D7F2EE,stroke:#0A7D70,stroke-width:1.5px,color:#053B35
    classDef c1 fill:#E4E1FA,stroke:#5A48C2,stroke-width:1.5px,color:#2A1F72
    classDef c2 fill:#DCEBFB,stroke:#2C62A0,stroke-width:1.5px,color:#12345C
    classDef c3 fill:#FDF1D2,stroke:#C98A0B,stroke-width:1.5px,color:#5C3E00
    class T,W,C c2
    class D,F c3
    class R c1
    class P,X c0
```

The dashboard only reads. It never changes anything in Azure DevOps. In real use the data sets are exported from Azure DevOps; in this demo, code makes them.

| Data set | What it holds | Where it comes from in Azure DevOps |
|---|---|---|
| `people` | Name, group, level, days off | The team, and full-day leave in the sprint capacity |
| `sprints` | Weekly sprints, Sunday to Thursday | Sprint dates |
| `tasks` | Project, phase, milestone, estimate, state, due date, quality rating | Work items; each project is an epic |
| `hours` | Hours per person, day and task | The history of *Completed Work* on each task |
| `logging` | When each hour was saved, and for which day | The same history, with its save time |

## The rules

| Rule | How it works |
|---|---|
| Baseline | 8 h for each working day. Weekends and personal days off are left out |
| Daily minimum | A finished working day below 4 h is marked in red |
| On time | Hours saved within 2 days of the work |
| Sunday plan | By Sunday evening, the sprint has at least 5 h of estimated tasks for each working day |
| Daily plan | At least 3 h of new tasks are added on each working day |
| Task data quality | Every task has a description, an estimate, an activity, a milestone and the right sprint |
| Stage gates | A stage is a **gap** when a task is late, or when it was skipped before later work |

The dashboard shows figures only. People make the decisions.

## The code

| File | What it does |
|---|---|
| [`index.html`](prototype/index.html) and [`styles.css`](prototype/styles.css) | The page and its design, in light and dark |
| [`rules.js`](prototype/rules.js) | All the calculations, in one place |
| [`views.js`](prototype/views.js) | The charts, tables, cards and filters |
| [`export.js`](prototype/export.js) | Builds the Excel file in the browser, with no library |
| [`dash.js`](prototype/dash.js) | A small engine that redraws the page when a filter changes |
| [`sample-data.js`](prototype/sample-data.js) | Makes the sample team, tasks and hours |
| [`tour-steps.js`](prototype/tour-steps.js) and [`tour.js`](prototype/tour.js) | The guided tour: its 12 steps, and the player that shows them |

To run it on your computer, download the repository and open `prototype/index.html`. The page needs internet for the chart library and the fonts.

---

**Nourhan Aly El-Deweek** · [LinkedIn](https://www.linkedin.com/in/nourhan-aly-el-deweek-09853a221) · [More projects](https://github.com/nourhanshaaban233-hub)
