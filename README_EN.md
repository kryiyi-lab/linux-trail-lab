[![Linux Trail Lab](docs/images/banner.svg)](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en)

<p align="center"><a href="README.md">简体中文</a> · <strong>English</strong></p>

<h1 align="center">Practice Linux incident response in your browser</h1>

<p align="center">
  <a href="https://kryiyi-lab.github.io/linux-trail-lab/?lang=en"><img src="docs/images/open-en.svg" width="184" alt="Open the lab"></a><br>
  <a href="https://kryiyi-lab.github.io/linux-trail-lab/?lang=en"><strong>https://kryiyi-lab.github.io/linux-trail-lab/?lang=en</strong></a><br>
  <a href="https://kryiyi-lab.github.io/linux-trail-lab/playground.html?lang=en"><strong>Open the standalone terminal ↗</strong></a> · No login or installation required.<br>
  Select <strong>EN</strong> or <strong>中文</strong> to switch languages. Your browser remembers your choice.
</p>

<p align="center">
  <a href="https://github.com/kryiyi-lab/linux-trail-lab/actions/workflows/pages.yml"><img alt="Test and deploy" src="https://github.com/kryiyi-lab/linux-trail-lab/actions/workflows/pages.yml/badge.svg?branch=main"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/License-MIT-267354"></a>
</p>

[**On-call handbook**](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en#handbook) · [36 Linux command examples](docs/commands.md) · [Daily question](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en#handbook/daily) · [Interview practice](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en#handbook/interview) · [Bookmarks and review](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en#handbook/saved)

**It's 02:14. The root filesystem on the orders database host is 98% full. Is the largest log file safe to remove?**

Open [incident 1](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en&case=1) and run `df -h /` in the simulated terminal. Trace the disk usage to a directory, check which files have been rotated and archived, then verify both free space and successful order writes.

[![Terminal recording of the first incident. Disk usage falls from 98% to 63% after the operator moves a verified archive.](docs/images/disk.gif)](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en&case=1)

[Part 2 · Rotation and alerts](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en#rotation). Diagnose a successful timer that leaves oversized logs, edit logrotate and systemd settings, compare 24 hours of growth, test Prometheus alerts and export a Markdown handoff. The browser simulates changes and validates the directives used in the exercise.

## Choose a lab

| Track | Practice | Question to investigate |
| --- | --- | --- |
| Linux fundamentals | [12 lessons](https://kryiyi-lab.github.io/linux-trail-lab/basic.html?lang=en) | How do you select matching lines from a file? |
| Free practice | [Standalone terminal](https://kryiyi-lab.github.io/linux-trail-lab/playground.html?lang=en) | How can a pipeline count requests by HTTP status code? |
| On-call engineering | [20 simulated incidents](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en#lab) | Nginx returns 502. Is the upstream listening on the expected port? |
| Bash automation | [4 challenges, 20 tests](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en#code) | Should a rollout proceed if the new version has received no requests? |
| Capacity planning | [3 interactive models](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en#sim) | Why can adding application replicas leave payments overloaded? |
| Web security | [Start at incident 15](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en&case=15) | After a policy change, how do you verify both allowed and denied requests? |
| Interview practice | [Review and export](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en#stats) | Which observation supports your decision? When would you roll back? |

Start with the guided hints. **查什么** suggests what to inspect, **拆参数** explains the flags, and **看示例** shows a sample command. For a second attempt, select **独立考核** before gathering evidence to hide the hints. The scripting workshop also includes downloadable Python exercises.

| [On call](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en&case=7) | [Bash workshop](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en#code) | [Capacity planning](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en#sim) |
| :---: | :---: | :---: |
| [![Readiness probe incident](docs/images/on-call.png)](docs/images/on-call.png) | [![Canary release script editor](docs/images/scripts.png)](docs/images/scripts.png) | [![Replica and retry controls](docs/images/capacity.png)](docs/images/capacity.png) |

## On-call handbook

- **Look up a symptom.** Start with [HTTP 502](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en#handbook/cases/2), compare the proxy log with the listening port and open the matching lab. Each of the 20 runbooks provides commands, output samples and recovery checks.
- **Try a command.** Search for [awk](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en#handbook/commands/awk), send the example to the standalone terminal and press Enter to run it. The [GitHub reference](docs/commands.md) includes all 36 examples in Chinese.
- **Answer a daily question.** [Twenty scenarios](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en#handbook/daily) rotate by local date. Your first answer is recorded. Retry mistakes separately, including [a Kafka backlog despite spare capacity](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en#handbook/quiz/13).
- **Practice interviews.** Give a 60-second answer on [readiness and liveness](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en#handbook/interview/7) before revealing the reference answer. Flag questions for another attempt.

[![An awk pipeline explained in the command reference](docs/images/handbook.png)](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en#handbook/commands/awk)

Export the handbook or just [your bookmarks](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en#handbook/saved) as Markdown. To move progress between browsers, export JSON under [Review](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en#stats). Importing a backup replaces current records, including cloud progress when signed in. Back up existing progress first. Keep these files private because they contain commands, sample output, script drafts and answers. Standalone terminal files stay in their original browser.

## Free practice · Count HTTP responses

[Open the terminal](https://kryiyi-lab.github.io/linux-trail-lab/playground.html?lang=en) and count how many of the five sample requests returned 503. Run the script to check your answer, then open it in Nano.

```bash
cat ~/projects/access.log
bash ~/scripts/status.sh
nano ~/scripts/status.sh
```

Try grouping by request path instead. Save with `Ctrl+O`, exit with `Ctrl+X`, then click `+` to run the script in another tab. Tabs share files and keep separate working directories, variables and histories. Press `Tab` to complete commands, paths and common flags. Press it again to see matches. Use `Ctrl+R` to search history.

[![Standalone terminal greeting with simulated Ubuntu system information and shortcuts](docs/images/playground.png)](https://kryiyi-lab.github.io/linux-trail-lab/playground.html?lang=en)

The browser simulates Ubuntu 24.04 on WSL2, with a subset of Bash and basic Nano and Vim editing. Services and networking use sample data. The terminal has no access to your computer’s files. When browser storage is available, only files under `/home/student` and appearance settings survive a reload. Clearing site data removes your files. The reset control in settings restores the sample files without affecting course progress.

## Six pods are running. Why can only two take orders?

A rollout has stalled just before lunch. Open [incident 7](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en&case=7) and run these commands in the **browser terminal**. Compare `READY` with `STATUS`, then use the events and release notes to explain the discrepancy.

```bash
kubectl get pods
kubectl describe pod orders-c
cat ~/incident/release.diff
```

<details>
<summary>Show the diagnosis and recovery checks</summary>

Four pods show `Running` but report `0/1` ready. The readiness probe receives HTTP 404 from `/health`. The new image serves readiness on `/ready`. A longer timeout would still leave the wrong path in place.

Try the corrected path on one new replica before continuing the rollout. Check for six ready pods, six available endpoints and successful synthetic orders over the last five minutes.

</details>

## Learning accounts

[Sign in with GitHub](https://kryiyi-lab.github.io/linux-trail-lab/?lang=en&account=login) to continue on another device. The first sign-in creates your learning account. All exercises work without an account. My practice shows saved progress, answers and evidence after sign-in. Guest records stay local until you choose to import them. Your browser remembers sign-in. Sign out on shared devices.

## How it works

```mermaid
flowchart LR
    UI["Browser UI"] <-->|Commands and output| Lab["Terminal worker"]
    Lab <--> FS["just-bash and virtual files"]
    Lab <--> Cases["Snapshots and evidence checks"]
    UI <-->|Scripts and results| Grade["Grading worker"]
    UI <--> Storage["Local progress and drafts"]
    UI <-->|Signed in| Cloud["Supabase Auth and PostgreSQL row-level security"]
```

The terminal interprets a subset of Bash. Docker, Kubernetes and monitoring data come from simulated scenarios. Commands run inside the browser. Keep credentials and customer data out of the lab. Guest progress stays in this browser. Signed-in progress syncs with Supabase. Standalone terminal files stay local.

## Run locally

Use Git and Python 3.7 or later. Browser dependencies are bundled, so serving the site requires no Node.js installation.

```bash
git clone https://github.com/kryiyi-lab/linux-trail-lab.git
cd linux-trail-lab
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Visit <http://127.0.0.1:8000/>. Press `Ctrl+C` to stop the server. If port 8000 is busy, use 18080 in both the command and the URL. Opening the HTML file directly can prevent modules and Web Workers from loading.

**Tests and deployment** · Run `npm test` from the repository root with Node.js 22+. On pushes to `main`, [GitHub Actions](.github/workflows/pages.yml) runs the tests before publishing `dist/` to GitHub Pages. [View deployment history](https://github.com/kryiyi-lab/linux-trail-lab/actions/workflows/pages.yml).

## Roadmap and contributions

Recent work and proposals are open for [discussion](https://github.com/kryiyi-lab/linux-trail-lab/issues).

- [ ] Vary logs and metrics across repeat attempts at the same incident.
- [ ] Model uneven partition loads to show how aggregate throughput can mask a backlog.
- [x] Back up and restore progress, bookmarks, review items and script drafts.

A good first contribution is a test for an alternative diagnostic command. See the [contributing guide](CONTRIBUTING.md#english) for file locations, sample data guidelines and test commands.

Star the repository to bookmark it or choose **Watch → Custom → Releases** for release notifications. [Star history](https://star-history.com/#kryiyi-lab/linux-trail-lab&Date)

## License

Original code and lessons are available under the [MIT license](LICENSE). Third-party components including [just-bash](https://github.com/vercel-labs/just-bash) retain their [licenses and notices](dist/vendor/LICENSE.txt).
