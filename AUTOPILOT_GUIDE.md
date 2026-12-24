# Autopilot Guide: kam se kam time mein Antigravity se poora project banwana

Sach: "ek go mein 100% sahi" ek prompt se guarantee nahi ho sakta. Lekin ye setup agent ko khud phases chalane, har phase par asli test chalane aur galat "done" bolne se rokne ke liye banaya hai. Tumhara kaam: 4 setup steps, 1 prompt, aur beech mein 4 jagah ruk kar kuch dena (keys, deploy).

## Step 1: Folder (10 min)
```bash
mkdir krikbuzz-live && cd krikbuzz-live && git init && mkdir docs
```
- Zip ki 12 `.md` files `docs/` mein.
- `antigravity-setup/` ke andar ki cheezein (`AGENTS.md` aur `.agents/` folder) project root mein.
- `.gitignore` banao: `node_modules/`, `.env`, `.env.*`, `!.env.example`, `dist/`, `*.log`.
- `.agents/` ko `.gitignore` mein MAT daalo (Antigravity ko index karna hai).
- `git add . && git commit -m "docs and agent setup"`.

## Step 2: Accounts aur keys (20 min, ye tumhe hi karna hai)
Atlas (free cluster, user, `0.0.0.0/0`, connection string), Groq key, GitHub repo push, Render aur Vercel login. Keys sirf `server/.env` mein jayengi, chat mein kabhi paste mat karna.

## Step 3: Extra skills (sirf 2, optional)
Maine apna `verify-before-done` aur `autopilot-build` already likh diya hai, wahi kaafi hai. Aur chahiye to ye verified-existing options hain:

| Option | Command | Kya deta hai | Risk |
|---|---|---|---|
| Debugging + verification skills (beginwithu/agent-skills) | `npx skills add beginwithu/agent-skills --skill systematic-debugging` phir `--skill verification-before-completion` | Bug ka root cause dhoondhna, evidence ke bina "done" na bolna | Chhota, 2 skills |
| AG Kit (vudovn/ag-kit) | `npx @vudovn/ag-kit init` | 47 skills, 20 agents, 13 workflows, `/verify` | Bada. Docs se hat sakta hai, mat lo jab tak time ho |
| Antigravity Awesome Skills (sickn33) | `npx antigravity-awesome-skills` | 1200+ skills | Bahut zyada, agent confuse hoga. Mat lo |

**Safety:** koi bhi third-party skill install karne se pehle uski `SKILL.md` khol kar padho (kya commands chalata hai). Skill ek tarah ka instruction hai; kharab skill agent se kuch bhi karwa sakti hai. Install ke baad Antigravity ke Customizations mein check karo ki dikhi ya nahi. Mera suggestion: sirf pehli row, ya kuch bhi nahi.

## Step 4: Ek prompt (ye paste karo, baaki wo khud karega)
```
Use the autopilot-build skill. Read AGENTS.md and docs/ANTIGRAVITY_MASTER_INSTRUCTIONS.md first, then every doc it lists.
Create docs/PROGRESS.md if missing. Build the whole project phase by phase from docs/IMPLEMENTATION_ROADMAP.md.
After every phase run the verify-before-done skill, show real command output, commit, and continue to the next phase automatically.
Stop only at the mandatory stop points in the skill, or if a phase fails 3 times, or if the docs conflict.
Before stopping, always write the current state to docs/PROGRESS.md.
```

## Beech mein tumhe ye 4 jagah karna hoga
| Agent kab rukega | Tum kya karoge |
|---|---|
| Phase 0 ke end par `.env` maang kar | `server/.env` mein Atlas URI, JWT_SECRET (lamba random), admin email/password. Phir likho: `continue` |
| Phase 4 ke baad deploy steps de kar | Render + Vercel par deploy (guide `ANTIGRAVITY_STEP_BY_STEP.md` mein). Phir `continue` |
| Phase 7/8 se pehle Groq key maang kar | `GROQ_API_KEY` `.env` mein. Phir `continue` |
| Phase 10 par Redis URL maang kar | Redis Cloud free DB banao, `REDIS_URL` daalo. Ya skip: "skip Phase 10" (agar time kam hai) |

Agar chat ruk jaye ya context bhar jaye, naya chat kholo aur wahi Step 4 wala prompt dobara do. `docs/PROGRESS.md` se wo wahin se resume karega.

## Hallucination se bachne ke 5 rules (tum bhi lagao)
1. Kabhi mat maano jab tak raw command output na dikhe. Jawab: "Show the command and raw output."
2. Har phase ke baad khud ek test chalao (jaise WebSocket disconnect/reconnect). Ye 3 cheezein khud dekho: replay (Phase 4), prediction double scoring (5), Groq band karke ball ka aana (8).
3. Agar agent kehta hai "I fixed it" to poochho: "Which test failed before and which passes now?"
4. Agent koi naya package ya URL suggest kare to: "Is it in the docs? If not, justify and wait for approval."
5. Antigravity model ka output Groq model ids jaise cheezon ko purane training data se likh sakta hai; isliye Groq ke `/models` endpoint se check ka rule skill mein daala hai.

## Time kam ho to cut order
Phase 10 (Redis) skip, innings summary skip, animations skip. M1 se M7 hamesha poore rakho; marks usi mein hain (M3: 20, M6: 18, M4: 15, M7: 15, M5: 10).

## Jab final ho jaye
```
Run Phase 11 and Phase 12. Audit everything against the checklist, with evidence for each item, then write docs/WALKTHROUGH.md.
```
Phir live URL phone par khud test karo, aur walkthrough 2 baar bol kar practice karo. Ye tumhe khud karna padega; agent iski jagah nahi le sakta.
