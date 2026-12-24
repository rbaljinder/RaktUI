# Roadmap

What comes next, in order. There are no dates and no version numbers yet: a step is done when everything under it is. What is ported
today, how close it is and what is missing stands in [status](status.md). Something you need sooner? Open an issue; what people ask
for moves up.

## Now: the craft

Everything that is there gets better before anything new comes.

- **Type.** Every size, weight, line height and letter space against the original, in every look. Figures that line up, words that stand
  in the true middle of buttons and fields, small words that stay sharp, no word cut that has room.
- **Spacing.** One rhythm in every component: the same room inside, between and around, at all three densities and down to a phone's
  width. Edges that ought to line up do.
- **Pixels.** The last cells that differ from the original, and hover, focus, pressed, open and disabled in every look, not in one.
- **Use.** Everything reached and worked by keyboard, the focus always where one expects it, targets easy to hit with a finger, menus
  that forgive a diagonal hand, lists as tall as what is in them.
- **Movement.** Rows that come, go and change places, panels that fold, menus and dialogs that enter and leave, buttons that give
  when pressed: short, calm, never in the way, and off for those who ask for that.
- **Browsers.** Chrome, Firefox and Safari alike: drawing, keys, touch and pasting.
- **Speed.** No picture late while scrolling, dragging or typing, also with a hundred thousand rows.

## Next: your own look

- **A theme maker** on the site: choose colours, type, corners and density on the live app, watch every component change, and take the
  look with you as a Blood file.

## Then: for everyone

- **For everyone.** Screen readers: the toolkit knows roles and names, but RaktUI has never been tried with VoiceOver, NVDA or Orca. Then
  the system's wish for less movement and more contrast, and small words in the red of `blood` at full contrast.
- **Ichor, Brimstone and Vein finished.** Block icons and dotted bars for Ichor, forged switches and pickers for Brimstone.
- **A clean start.** The README followed word by word on a fresh Mac and a fresh Linux machine.

## Then: build your own

- **Start in one step.** A command that makes a new app with a window, a look and a page in it, instead of copying a folder.
- **Guides by example.** Forms with checks, a table over an API, undo, a page for a phone, a component of your own, each a small app.
- **Every component on a page of its own**, made from Bloodpanel's stories: its code, its options and its keys, to search and to link to.
- **Smaller downloads.** Only the looks, letters and parts an app uses, on the desktop and in the browser.

## Then: for real apps

- **Windows and Linux as good as the Mac.** Windows has not been tried at all. Wayland, input methods and pointer shapes on Linux.
- **Languages.** Dates, numbers and sorting by the reader's language, and writing from right to left.
- **Files and clipboard** taken care of by the library: choosing, dropping, copying, instead of by each app.
- **Data that lasts.** Pages of rows as they are scrolled to, changes made offline and sent later, and live updates.
- **Names that stay.** Public names settle, and a change that breaks an app is written down with how to move.

## After that

- A package anyone can add by name, once Blood has a place for them.
- More whole apps to start from, and looks by other people.
- Bloodpanel as a project of its own, for any library built on Blood's toolkit.
- The changes to Blood's toolkit offered back to Blood, one by one, so that RaktUI needs no copy of it.
- Phones as native apps. The toolkit has the beginnings of iOS.

## Not planned

- A web view, HTML or CSS underneath. RaktUI draws every pixel itself, in the browser too.
- A second set of components per platform. An app looks the same everywhere; only keys and windows follow the system.
