/* The main menu, start to finish (dev only, never in the build).   node tools/stress/menuflow.cjs [--shots]
   Until Dec 18 2026 this checked the one radar with five bonus blips, SURPRISE ME, PICK A TOWN and CHALLENGES. Sean: "Sub menus are
   confusing" / "I want the least amount of buttons but with all the options": the menu is one game at a time now, and its checks live
   in menue.cjs. This name is kept so the old command still runs the menu's checks. */
require('./menue.cjs');
