# Languages

An app speaks one language at a time, and can change it while it runs. The library's own words, from "Copy" to "Showing 1–5 of 7",
come in German, Spanish, French, Hindi, Punjabi and Japanese beside English. In Bloodpanel, `languages/languages` shows a form and a
table in each of them, and the toolbar puts every other story into it too.

The translations were made by a model. Nobody who speaks the languages from birth has read them through yet: corrections are welcome.

## Speak another language

```rust
// In `on`, when somebody chooses German.
t.ask_tongue("de", ["words/de.json"])
```

From the next frame on everything on the screen is said in German. `rakt.run` and the page of a browser app see to it, and in a
browser the words are fetched first. The list names your app's own files, from its assets folder; leave it out and only the library
changes. To start in a language, ask for it before the first frame.

## Your app's messages

Write them in English where they are drawn, and have the theme say them:

```rust
rakt.button(mut v, t, "book", t.say("Book my visit"), rakt.ButtonSpec { variant: .Primary }, .Book)
rakt.words(mut v, t, "who", t.say_of("Booked by {name}", [("name", donor.name)]), rakt.WordsSpec {})
rakt.words(mut v, t, "left", t.count("{n} chair free", "{n} chairs free", free), rakt.WordsSpec {})
```

`words/de.json` has the rest, by the English:

```json
{
  "Book my visit": "Termin buchen",
  "Booked by {name}": "Gebucht von {name}",
  "{n} chairs free": ["{n} Platz frei", "{n} Plätze frei"]
}
```

A message without a translation is said in English. A whole sentence is one message: what stands in its gaps can move to where the
language wants it. Never join half sentences.

A message with a number in it has as many forms as the language does: one in Japanese, two in German, three in Polish, six in Arabic,
in the order of `Tongue.forms`.

Names of people and things, and whatever else is data, are not looked up. Say so yourself where a value has a translation:
`t.say(stage.said())`.

## Dates, numbers and order

| | English | German | Hindi |
|---|---|---|---|
| `t.tongue.number("1234567.5")` | 1,234,567.5 | 1.234.567,5 | 12,34,567.5 |
| `t.tongue.money(1284.5, "€")` | €1,284.50 | 1.284,50 € | €1,284.50 |
| `t.tongue.percent(0.125)` | 12.5% | 12,5 % | 12.5% |
| `t.tongue.date(2026, 5, 28)` | May 28, 2026 | 28. Mai 2026 | 28 मई 2026 |
| `t.tongue.clock(570)` | 9:30 AM | 09:30 | 9:30 AM |

The library's fields and pickers do the same by themselves. A number field takes a comma for the point where people write one, a date
field has its day first, and the week begins on a Monday where it does. What your app gets stays plain: `1250.5`, `2026-05-28`.

Charts and sliders follow too, as long as they write their figures the library's own way. What a `format` of your app says is left alone.

A table sorts names with accents beside those without, and Swedish's å, ä and ö after z. For lists of your own there is
`t.tongue.sort_key(name)`.

## A language the library does not have

Copy `assets/words/de.json` to a file named after your language's code, such as `it.json`, and translate the right side.
`assets/words/en.txt` lists every message, and

```sh
python3 tools/words.py it
```

says which are missing, which nothing says any more, and which lost a gap or a form. `@name`, `@months`, `@months short`, `@weekdays`
and `@weekdays short` are the names of the language, the months and the days.

## Not there yet

- Arabic, Hebrew and other writing from right to left is drawn as it is read, but the page is not turned round: columns, icons and
  the caret in a field still go from left to right.
- What a screen reader is told when something is moved or dropped is in English, and so are the letters AM and PM in a time field and what is wrong with a line of JSON.
- Bloodpanel itself speaks English; only what it shows changes.
