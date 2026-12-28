# Forever Multibox

**Play a team of up to 5 of your own characters in WoW Forever. Free.**

The add-on sets up bars, keys, follow, invites and loot on every character. You make your team in the game. The optional Windows launcher opens and arranges your game windows. You press each key yourself, one window at a time.

**Website, videos and help:** https://forevermultibox.com/

**New here?** Watch the 3-minute video: [How to set up a multibox team](https://www.youtube.com/watch?v=bsBhlrmOOnc)

## Download

**[Get the latest release](../../releases/latest)** and download the `ForeverMultibox-v<version>.zip` file under Assets.

It has the add-on and the optional Windows launcher in one zip. Only want the add-on? Get it from [CurseForge](https://www.curseforge.com/wow/addons/forever-multibox) or [Wago](https://addons.wago.io/addons/forever-multibox).

## Install

Check the zip before you unzip it. Each release lists its SHA256 checksum. In PowerShell, run `Get-FileHash .\ForeverMultibox-v<version>.zip` (or in Command Prompt, `certutil -hashfile ForeverMultibox-v<version>.zip SHA256`) and compare. If it doesn't match, stop: delete the file and don't run it. A match only means your file is the one we published and arrived intact; it doesn't prove the file is safe. The launcher isn't code-signed yet, so Windows may warn you about it; whether to run it after checking is your choice. Rather not run an unsigned program? Use the add-on on its own from CurseForge or Wago: it works without the launcher.

1. Close the game and the launcher.
2. Unzip into your `_forever_` folder. You should get `_forever_\Interface\AddOns\ForeverMultibox`.
3. Run `Interface\AddOns\ForeverMultibox\App\Forever Multibox.exe`. The setup takes about 3 minutes.

**No launcher?** You need version 1.83 or newer (`/fmb about` shows yours).

1. Log a different WoW account into each game window.
2. On the leader, type `/invite Name` for each teammate. Accept in each follower's window.
3. Check everyone is in the party. In one window per account, press **Make this group my team** in the hub (`/fmb`) or type `/fmb maketeam`.
4. Press **Reload UI** in every window, then answer the bar question on each character.

**Updating:** close the game and the launcher, then unzip the new version over the old one. Your teams and settings are kept.

## What you get

- **Start my team:** one button opens your game windows and puts each one in its place. It enters your saved login only if you turned that on and the launcher's Strict mode is off. You press Enter World yourself.
- **Next window key:** your side mouse button (Mouse 4) or the ` key brings up the next window. You can pick any key.
- **9 window layouts** for one or two screens, including click-to-swap: click a small window and it goes big. Press **Ctrl+L** in it to give that character the lead. The lead never changes in a fight.
- **Bars and keys set up for you**, but only after you say yes. **1** attack, **4** loot, **5** follow, **Alt+3** eat or drink. `/fmb bars restore` puts your old bars back.
- **Take Lead** with Ctrl+L. The lead never changes in a fight.
- **The hub** (`/fmb`): a Start here checklist, your team, your real keys, and gear your teammates can use.
- **Window keys** (new in 1.83.1, optional): one key per window brings that window straight to the front.
- **Mirrors** (new in 1.83.2, optional): live copies of part of a game window, such as a follower's health bar, that you place where you like. They never press anything.
- **Strict mode:** turns off everything the add-on does by itself. It is on for a new install. The launcher has its own Strict mode, and picking **Hands-on** in the setup turns on both.

## How it plays

**One key press, one window at a time.**

- A team key works only in the window you're playing.
- Your keys and clicks are never copied to other windows.
- Fighting, moving, casting and choosing targets start with your own key press. Use Follow in each follower's window. Some team keys also start Follow. Once it starts, the character keeps following the leader or the teammate ahead.

Outside Strict mode a few small chores can happen by themselves, like accepting your own characters' invites, repairing and selling grey junk. Each has its own switch, and the add-on's Strict mode turns them all off. Loot rolls, shared quests and a choice of quest reward always wait for your own click.

## Good to know

- You need one WoW account per window. They can all be on one Battle.net login.
- WoW Forever, and Windows 10 or 11 for the launcher.
- Bartender4 is optional and recommended. ElvUI and Dominos support is coming, not tested yet.
- The add-on works without the launcher; the launcher is an optional extra.
- Public beta: it works and is used daily, but expect rough edges.

## Help

Questions and bug reports: **https://discord.gg/R5DmqJFu5a**

In the game, `/fmb bug` makes a short report you can paste there.

---

Free · fan-made · not affiliated with Blizzard Entertainment
Read Blizzard's rules on multiboxing yourself; you use it at your own risk.
