[![Linux Trail Lab](docs/images/banner.svg)](https://kryiyi-lab.github.io/linux-trail-lab/)

<p align="center"><a href="README.md">简体中文</a> · <strong>English</strong></p>

<h1 align="center">Practice Linux incident response in your browser</h1>

<p align="center">
  <a href="https://kryiyi-lab.github.io/linux-trail-lab/"><img src="docs/images/open-en.svg" width="184" alt="Open the lab"></a><br>
  <a href="https://kryiyi-lab.github.io/linux-trail-lab/"><strong>https://kryiyi-lab.github.io/linux-trail-lab/</strong></a><br>
  <a href="https://kryiyi-lab.github.io/linux-trail-lab/playground.html"><strong>Open the standalone terminal ↗</strong></a> · No login or installation required.<br>
  The interface and exercises are in Simplified Chinese.
</p>

<p align="center">
  <a href="https://github.com/kryiyi-lab/linux-trail-lab/actions/workflows/pages.yml"><img alt="Test and deploy" src="https://github.com/kryiyi-lab/linux-trail-lab/actions/workflows/pages.yml/badge.svg?branch=main"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/License-MIT-267354"></a>
</p>

**It's 02:14. The root filesystem on the orders database host is 98% full. Is the largest log file safe to remove?**

Open [incident 1](https://kryiyi-lab.github.io/linux-trail-lab/?case=1) and run `df -h /` in the simulated terminal. Trace the disk usage to a directory, check which files have been rotated and archived, then verify both free space and successful order writes.

[![Terminal recording of the first incident. Disk usage falls from 98% to 63% after the operator moves a verified archive.](docs/images/disk.gif)](https://kryiyi-lab.github.io/linux-trail-lab/?case=1)

## Choose a lab

| Track | Practice | Question to investigate |
| --- | --- | --- |
| Linux fundamentals | [12 lessons](https://kryiyi-lab.github.io/linux-trail-lab/basic.html) | How do you select matching lines from a file? |
| Free practice | [Standalone terminal](https://kryiyi-lab.github.io/linux-trail-lab/playground.html) | How can a pipeline count requests by HTTP status code? |
| On-call engineering | [20 simulated incidents](https://kryiyi-lab.github.io/linux-trail-lab/#lab) | Nginx returns 502. Is the upstream listening on the expected port? |
| Bash automation | [4 challenges, 20 tests](https://kryiyi-lab.github.io/linux-trail-lab/#code) | Should a rollout proceed if the new version has received no requests? |
| Capacity planning | [3 interactive models](https://kryiyi-lab.github.io/linux-trail-lab/#sim) | Why can adding application replicas leave payments overloaded? |
| Web security | [Start at incident 15](https://kryiyi-lab.github.io/linux-trail-lab/?case=15) | After a policy change, how do you verify both allowed and denied requests? |
| Interview practice | [Review and export](https://kryiyi-lab.github.io/linux-trail-lab/#stats) | Which observation supports your decision? When would you roll back? |

Start with the guided hints. **查什么** suggests what to inspect, **拆参数** explains the flags, and **看示例** shows a sample command. For a second attempt, select **独立考核** before gathering evidence to hide the hints. The scripting workshop also includes downloadable Python exercises.

| [On call](https://kryiyi-lab.github.io/linux-trail-lab/?case=7) | [Bash workshop](https://kryiyi-lab.github.io/linux-trail-lab/#code) | [Capacity planning](https://kryiyi-lab.github.io/linux-trail-lab/#sim) |
| :---: | :---: | :---: |
| [![Readiness probe incident](docs/images/on-call.png)](docs/images/on-call.png) | [![Canary release script editor](docs/images/scripts.png)](docs/images/scripts.png) | [![Replica and retry controls](docs/images/capacity.png)](docs/images/capacity.png) |

## Free practice · Count HTTP responses

[Open the terminal](https://kryiyi-lab.github.io/linux-trail-lab/playground.html) and count how many of the five sample requests returned 503. Run the script to check your answer, then open it in Nano.

```bash
cat ~/projects/access.log
bash ~/scripts/status.sh
nano ~/scripts/status.sh
```

Try grouping by request path instead. Save with `Ctrl+O`, exit with `Ctrl+X`, then click `+` to run the script in another tab. Tabs share files and keep separate working directories, variables and histories. Press `Tab` to complete commands, paths and common flags. Press it again to see matches. Use `Ctrl+R` to search history.

[![Standalone terminal greeting with simulated Ubuntu system information and shortcuts](docs/images/playground.png)](https://kryiyi-lab.github.io/linux-trail-lab/playground.html)

The browser simulates Ubuntu 24.04 on WSL2, with a subset of Bash and basic Nano and Vim editing. Services and networking use sample data. The terminal has no access to your computer’s files. When browser storage is available, only files under `/home/student` and appearance settings survive a reload. Clearing site data removes your files. The reset control in settings restores the sample files without affecting course progress.

## Six pods are running. Why can only two take orders?

A rollout has stalled just before lunch. Open [incident 7](https://kryiyi-lab.github.io/linux-trail-lab/?case=7) and run these commands in the **browser terminal**. Compare `READY` with `STATUS`, then use the events and release notes to explain the discrepancy.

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

## How it works

```mermaid
flowchart LR
    UI["Browser UI"] <-->|Commands and output| Lab["Terminal worker"]
    Lab <--> FS["just-bash and virtual files"]
    Lab <--> Cases["Snapshots and evidence checks"]
    UI <-->|Scripts and results| Grade["Grading worker"]
    UI <--> Storage["Local progress and drafts"]
```

The terminal interprets a subset of Bash. Docker, Kubernetes and monitoring data come from simulated scenarios. Commands run inside the browser. Keep credentials and customer data out of the lab. Progress stays in the current browser and does not sync across devices or origins.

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

These ideas are open for [discussion](https://github.com/kryiyi-lab/linux-trail-lab/issues).

- [ ] Vary logs and metrics across repeat attempts at the same incident.
- [ ] Model uneven partition loads to show how aggregate throughput can mask a backlog.
- [ ] Add local progress backup and restore across devices.

A good first contribution is a test for an alternative diagnostic command. See the [contributing guide](CONTRIBUTING.md#english) for file locations, sample data guidelines and test commands.

Star the repository to bookmark it or choose **Watch → Custom → Releases** for release notifications. [Star history](https://star-history.com/#kryiyi-lab/linux-trail-lab&Date)

## License

Original code and lessons are available under the [MIT license](LICENSE). Third-party components including [just-bash](https://github.com/vercel-labs/just-bash) retain their [licenses and notices](dist/vendor/LICENSE.txt).
