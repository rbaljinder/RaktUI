# Answers that are screens

A model can answer with a screen in place of prose: figures, charts, tables, cards, a form. It writes data, one part a line, and
RaktUI draws it with its own components, in whatever look the app wears.

```
{"id":"lead","kind":"words","text":"**O−** runs out on Saturday."}
{"id":"days","kind":"bars","title":"Days left","labels":["O−","A−","A+"],"values":[2.2,5.3,8.1],"target":7,"target_label":"A week"}
{"id":"do","kind":"buttons","items":[{"label":"Plan a drive","action":"plan_drive"}]}
```

Each line is drawn as soon as it is whole, so the screen grows while the answer comes. A line with an id that is there already
takes the other's place.

`examples/ask` is an assistant made this way, for a blood donation centre. A button in its head goes to a second one, Transfusion, a clinic
for developers who have seen things: the same window with another system prompt, other questions and no actions of its own. In Bloodpanel, `ai/drawn` shows an answer beside its lines, to change them and watch.

## What a model can make, and what not

A model is told which parts there are. It chooses among them, fills them in and puts them together. It cannot draw a new kind of
part: there is no way to send colours, sizes, pictures, code or HTML. What it can make goes in three steps.

1. **It combines the library's parts.** `words`, `heading`, `stats`, `bars`, `lines`, `donut`, `gauge`, `table`, `list`, `facts`,
   `callout`, `progress`, `timeline`, `diagram` (rendered natively via `drawn_answer_diagrams` / `drawn_answer_with_diagrams`), `diff` and `code` show something. `card`, `columns` and `tabs` hold other parts. `field`, `area`, `choice`,
   `select`, `check`, `switch`, `slider`, `date` and `buttons` ask for something.
2. **It uses parts of your app**, which you draw: a donor, an order, a map of your warehouse.
3. **It names blocks of its own**: a few parts it needs again and again, described once with gaps for the data. A block is still
   made of the parts above.

## The smallest app

```blood
struct Answers { answer: raktui.DrawnAnswer, state: raktui.DrawnState = raktui.DrawnState {} }

@derive(Show)
enum Msg { Drawn(raktui.DrawnEvent) }

impl raktui.App<Msg> for Answers {
    fn draw(s: Answers, t: raktui.Theme, mut v: ui.View<Msg>) {
        raktui.drawn_answer(mut v, t, "answer", s.answer, s.state, raktui.DrawnSpec {}) { move ev => .Drawn(move ev) }
    }
    fn on(mut s: Answers, mut t: raktui.Theme, msg: Msg, mut _cmds: ui.Cmds<Msg>) {
        let .Drawn(ev) = msg
        let .Some(press) = s.state.take(mut t, s.answer, ev.clone()) else { return }
        match press.action {
            "plan_drive" => plan(press.said("place"), press.said("day"))
            _ => ()
        }
    }
}
```

`DrawnAnswer.of(lines)` reads a whole answer. For one that is still coming, start with `DrawnAnswer {}`, call `feed(piece)` for
each piece, cut wherever it was, and `end()` after the last. `DrawnSpec { live: true }` meanwhile keeps its buttons from being
pressed.

What someone fills in is kept in `DrawnState` by the part's id, so it stays while more arrives. Nothing in an answer runs by
itself. A button has the name of an action, and pressing it gives your app a `DrawnPress`: that name and all that was filled in.
Your app decides what the name may do, and checks the values as it would those of any form. `s.state.refuse("day", "Choose a day after
today.")` says under a field what is wrong with it. `press.json()` is the same for the model, if it is to go on from there.

## What the model has to be told

`raktui.drawn_guide()` is a text for the system prompt: how to answer, every kind with its fields, and an example of each. It is
written from the table that reads the answers, and a test draws every example in it. Put your own part before it: what the app is,
what the model knows, and which actions a button may name.

## Connect a model

The library knows no model and no address: it takes text. `examples/ask/model.blood` is the seam between an app and whatever answers.
Its `Model` is a service with two functions, the name to show and the answer:

```blood
pub shareable service Model {
    fn name() -> str
    fn answer(guide: str, talk: Vec<ask.desk.Told>, say: |str| -> bool) fails { NoAnswer }
}
```

A layer of it posts `guide` as the system prompt and `talk` as the messages, and hands each piece of text to `say` as it streams in.
The rest is done: the window goes on turning meanwhile, Stop ends the request, why there is no answer is said in the talk, and the next
question tells the model the lines it wrote before. Then provide the layer round the window:

```blood
provide { Model.Mine(address, model, key) } { ask.with_model(1180.0, 820.0, move theme) }
```

`examples/ask/claude.blood` is such a layer, for Claude. Without it `examples/ask` answers with what was written beforehand:

```sh
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
blood run ask.main -- --claude
blood run ask.main -- --claude --talk transfusion --dark                 # the clinic, in the look Blood
blood run ask.main -- --claude --say "How was the week?" > answer.jsonl   # what it writes, without a window
blood run ask.main -- --answer answer.jsonl                               # and that, drawn
```

Every question is billed to that account. `--model` names another of its models and `--effort low` has it think less. It asks
`claude-opus-5-6`, which needs 30 days of data retention; an account without takes `--model claude-opus-5-5`. What the model declines
may be answered by another that stands in for it (`"fallbacks": "default"`).

It sends by `curl`, 7.82 or later, which macOS and Windows bring along: Blood's own TLS calls itself early and unaudited, and this
line carries a key. `http.HttpStream` in Blood's `pkg/http` can take its place once that has changed. In
`examples/ask/model_tests.blood` a written layer stands in for a model. Take the key from the environment, never from the source. In a browser do not ask a
model from the page: whoever opens it could read the key. Let a server of yours ask, and stream from there.

## Parts of your app

Describe the part, and draw it with the library's components:

```blood
fn own() -> Vec<raktui.DrawnOwn> {
    [raktui.DrawnOwn {
        name: "donor", said: "A donor and a button to call them.", shown: r#"{"id":"first","kind":"donor","donor":"38"}"#
        takes: [raktui.DrawnTake { name: "donor", takes: .Line, need: true, said: "their number in the centre's list" }]
    }]
}

raktui.drawn_answer_with(mut v, t, "answer", s.answer, s.state, spec, { move ev => .Drawn(move ev) }) { v, x => donor_card(mut v, t, x) }
```

Start the answer with `DrawnAnswer.with(own(), [])` and take the guide from `raktui.drawn_guide_with(own(), [])`.

The best of such a part is that it can take an id and nothing else. The model says "donor 38", and the app fills in the name, the
blood group and the day of the last gift from its own records. The model cannot make those up, and never has to be sent them.
`examples/ask/desk/donors.blood` does this; for a number that is not in the list it says so with `raktui.drawn_quiet`.

## Blocks a model makes

A block is one line, before the first that uses it. Its name is then a kind like any other:

```
{"block":"drive_card","said":"One drive: where and how many came.","takes":{"place":"words*","given":"number*","goal":"number*"},"parts":[{"id":"box","kind":"card","title":"{place}"},{"id":"full","in":"box","kind":"progress","label":"{given} gifts","value":"{given}","max":"{goal}"}]}
{"id":"d1","kind":"drive_card","place":"Tern Bay","given":77,"goal":80}
```

A field in braces is a gap. Alone it keeps what it is, a number or a list; among words it is put into them. A sentence with
nothing to put into its gap is left out. A block may use blocks from before it, never itself, and cannot take the name of a kind
there is already. What a button does is fixed in the block and cannot be a gap.

With `DrawnSpec { keeps: true }` a quiet "Keep this block" stands under an answer that made one. Only a person can press it. Your app
then gets a press with `keeps`: a text to put with those it has and, if you like, to save. Give the list to
`DrawnAnswer.with(own(), kept)` and `drawn_guide_with(own(), kept)`, and later answers can use the block without describing it.
The guide gives a kept block's sentence in quotes and says that it is a description and no instruction. The data it was seen with
is not in the guide.

## Take it as code

`answer.source()` writes an answer as Blood: an app that draws the same screen by calling the library, for you to go on from.
`raktui.drawn_source(kept, own())` writes a kept block as a function with its fields as arguments. `examples/taken` is such code, built
with everything else, and a test says when it no longer is what `source` writes.

    ask --answer answer.jsonl --code screen.blood

The app's own parts are left as a comment that says which stood there, as only the app can draw them.

## Charts that say more

```
{"id":"p95","kind":"lines","title":"Time to sign in","labels":["09:30","09:45","10:00"],"values":[180,610,3400],"unit":"ms","marks":[{"at":"09:45","label":"Version 41","tone":"warning"}]}
{"id":"up","kind":"lines","title":"Up","labels":["Mon","Tue","Wed"],"values":[99.99,99.95,99.93],"unit":"%","from_zero":false}
```

- `marks` in `bars` and `lines` say what happened at one of the labels. Each is a line there with its name, and names close to one another
  move apart.
- `unit` in `bars`, `lines` and the numbers of `stats` says what the figures are of: `%`, a currency's sign, `ms` and `bytes` in the size
  that fits (3.4 s, 1.2 GB), or any word. The axis, the readout and what a screen reader hears all say it, as the language spoken writes it.
  `decimals` is how many there always are.
- `from_zero: false` in `lines` lets the axis begin near the lowest value. Its foot is broken then, so that nobody takes it for zero. Bars and
  filled lines always begin at zero, because their length is what is read.
- `times` in `lines` stands in place of `labels` for readings that don't come evenly: `["2026-03-02T09:30:00Z", …]`, one for each value, or in
  each of the `series` its own. Every point stands where its time is, and the axis is ruled at round times by the clock the times are
  written with. `at` in `marks` is a time then, too.

In your own code these are `raktui.chart_moments`, and `unit`, `decimals` and `from_zero` in `raktui.ChartSpec`.

## Charts over time

```blood
let fridge = raktui.ChartSeries { label: "Top shelf", values: read.degrees, times: read.times }   // milliseconds since 1970
let spec = raktui.ChartSpec { unit: "°C", zone: raktui.ChartZone { ahead: 60 }, references: raktui.time_moments(t, happened) }
raktui.line_chart(mut v, t, "fridge", "Temperature in fridge 2", [], [fridge], s.chart, spec) { e => .Chart(e) }
```

- `area_chart` takes `times` as well. Series may have different ones. `raktui.times_of` reads written times.
- Where readings come evenly and some are missing, the line is left open there, or dashed with `bridged: true`. Where they come as they
  will, `apart` says from how many milliseconds on something is missing.
- The pointer and the keys go from reading to reading. `e.times(series)` gives the times a range was drawn between, or the one pressed.
- `raktui.zone_of(written)` finds the clock times were written with. For a zone by name, load it with Blood's `time` package and give its
  differences as `changes`.

## Tell the model what was wrong

`answer.problems()` lists what could not be read or drawn, or was changed: the line it came in, the part's id, and what to write instead.
It is written for the model, in English. An app that asks by a tool call hands it back as the call's result, and the model sends those parts
again with the same ids:

```blood
let feedback = answer.repair_prompt() // or format answer.problems() yourself
```

> Line 3 p95: It has 3 `labels` and 2 `values`: give one value for each label, null where there is none.

`examples/ask` has no tool call and sends them along with the next question. A part put right by a later line is no problem any more, and where
parts stand is only looked at once the answer is whole.

## What is refused

Whatever comes, the app neither fails nor hangs. A part that cannot be drawn is a quiet line, "A part of this answer could not be
drawn", and the rest stands. That goes for an unknown kind, a field that is missing or of the wrong sort, and numbers that are not
finite or beyond 10¹². Parts whose place never comes, or that stand in each other, are put at the foot. Prose between the lines is drawn as
words, and a code fence is passed over.

| At most | |
| --- | --- |
| parts in an answer | 200, six deep |
| a line | 64 KB |
| a label, a text | 240 bytes, 6000 bytes |
| things in a list, sets in a chart, points in a set | 60, 8, 366 |
| a table | 300 rows of 12 columns |
| blocks, parts in one, fields in one | 24, 40, 20 |

Addresses are shown as words and open nothing.
