import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, daysUntil, daysSince } from "../src/domain/dates.js";
import { RATING, nextProgress, isDue, dueQueue } from "../src/domain/srs.js";
import { STATUS, statusOf, clozeTarget, splitAtWord, parseLines, groupByStruktur, inboxOrder, UNSORTED } from "../src/domain/phrases.js";
import { EMPTY_FILTER, matches, sortRows, pageOf, visibleSelection, toggleAll } from "../src/domain/filter.js";
import { toCsv } from "../src/domain/csv.js";
import { partnerPrompt, examinerPrompt } from "../src/domain/prompts.js";

test("dates: addDays crosses month ends and DST", () => {
  assert.equal(addDays("2026-11-30", 1), "2026-12-01");
  assert.equal(addDays("2026-03-28", 2), "2026-03-30");
  assert.equal(addDays("2026-12-01", 0), "2026-12-01");
});

test("dates: daysUntil counts to 09:00 of the exam day and never goes negative", () => {
  const now = new Date("2026-12-01T10:00");
  assert.equal(daysUntil("2026-12-14", now), 13);
  assert.equal(daysUntil("2026-11-20", now), 0);
  assert.equal(daysUntil("", now), null);
});

test("srs: hard/good/easy move boxes and schedule the next review", () => {
  const day = "2026-12-01";
  const first = nextProgress(undefined, RATING.GOOD, day);
  assert.deepEqual(first, { box: 1, due: "2026-12-02", seen: 1, wrong: 0, last: day });
  const easy = nextProgress({ box: 4, seen: 3, wrong: 1 }, RATING.EASY, day);
  assert.deepEqual([easy.box, easy.due], [5, "2026-12-31"], "capped at the top box, 30 days");
  const hard = nextProgress(easy, RATING.HARD, day);
  assert.deepEqual([hard.box, hard.due, hard.wrong], [4, "2026-12-15", 2], "one box down, counted as a weak spot");
  assert.equal(nextProgress(undefined, RATING.HARD, day).due, "2026-12-02", "never below box 1: back tomorrow");
});

test("srs: before the exam no gap exceeds a fifth of the days left", () => {
  const day = "2026-12-01";
  assert.equal(nextProgress({ box: 4 }, RATING.EASY, day, "2026-12-15").due, "2026-12-04", "14 days left → 3-day gap");
  assert.equal(nextProgress({ box: 4 }, RATING.EASY, day, "2026-12-04").due, "2026-12-02", "at least 1 day");
  assert.equal(nextProgress({ box: 4 }, RATING.EASY, day, "2026-11-20").due, "2026-12-31", "exam over: no cap");
});

test("srs: due queue puts weakest and most overdue first, skips future ones", () => {
  const day = "2026-12-01";
  const progress = { a: { box: 2, due: "2026-11-30" }, b: { box: 0, due: "2026-11-29" }, c: { box: 1, due: "2026-12-05" } };
  const queue = dueQueue([{ id: "a" }, { id: "b" }, { id: "c" }, { id: "n" }], progress, day).map(p => p.id);
  assert.deepEqual(queue, ["n", "b", "a"]);
  assert.equal(isDue(progress, "c", day), false);
});

test("phrases: missing status counts as active", () => {
  assert.equal(statusOf({}), STATUS.ACTIVE);
  assert.equal(statusOf({ status: STATUS.NEW }), STATUS.NEW);
});

test("phrases: cloze uses lueke when present, else a rotating word", () => {
  assert.equal(clozeTarget({ id: "t1", de: "Ich warte auf die S-Bahn.", lueke: "auf" }), "auf");
  assert.equal(clozeTarget({ id: "t2", de: "Ich freue mich auf das Wochenende.", lueke: "freue mich" }), "freue mich");
  assert.equal(clozeTarget({ id: "t3", de: "Das ist z.B. gut.", lueke: "z.B." }), "z.B.");
  const p = { id: "x", de: "Ich warte auf die Bahn." };
  const a = clozeTarget(p, 0), b = clozeTarget(p, 1);
  assert.notEqual(a, b);
  assert.ok(["warte", "auf", "die", "Bahn"].includes(a));
});

test("phrases: splitAtWord matches whole words only, umlauts included", () => {
  assert.deepEqual(splitAtWord("Die USA sind ungewisser als Europa.", "als"), ["Die USA sind ungewisser ", " Europa."]);
  assert.deepEqual(splitAtWord("Ich bin müde, aber du bist müder.", "müde"), ["Ich bin ", ", aber du bist müder."]);
});

test("phrases: parseLines splits on = and drops blank lines", () => {
  assert.deepEqual(parseLines("Ich denke nach. = Let me think\n\n  Es klappt  \n"), [
    { de: "Ich denke nach.", en: "Let me think" },
    { de: "Es klappt", en: "" },
  ]);
});

test("phrases: groups are alphabetical with Unsortiert last; inbox puts 'later' last", () => {
  const list = [{ id: "1", struktur: "Passiv" }, { id: "2" }, { id: "3", struktur: "Futur" }];
  assert.deepEqual(groupByStruktur(list).map(([name]) => name), ["Futur", "Passiv", UNSORTED]);
  const inbox = [{ id: "a", status: "neu", struktur: "A" }, { id: "b", status: "neu", struktur: "B" }, { id: "c", status: "aktiv" }];
  assert.deepEqual(inboxOrder(inbox, new Set(["a"])).map(p => p.id), ["b", "a"]);
});

test("filter: combines fields, inclusive dates, learning level", () => {
  const progress = { b: { box: 4 } };
  const rows = [
    { id: "a", de: "Es hat geklappt.", datum: "2026-11-27", struktur: "Ausdrücke mit es", status: "neu" },
    { id: "b", de: "Ich bin gefahren.", en: "I drove", datum: "2026-11-04", struktur: "Perfekt" },
  ];
  const ids = f => rows.filter(p => matches(p, { ...EMPTY_FILTER, ...f }, progress)).map(p => p.id);
  assert.deepEqual(ids({}), ["a", "b"]);
  assert.deepEqual(ids({ q: "DROVE" }), ["b"]);
  assert.deepEqual(ids({ from: "2026-11-27", to: "2026-11-27" }), ["a"]);
  assert.deepEqual(ids({ status: "aktiv" }), ["b"]);
  assert.deepEqual(ids({ level: "nie" }), ["a"]);
  assert.deepEqual(ids({ level: "sitzt" }), ["b"]);
});

test("filter: sorts by text the German way and by box numerically", () => {
  const rows = [{ id: "1", de: "Zug" }, { id: "2", de: "Ärger" }, { id: "3", de: "Bahn" }];
  assert.deepEqual(sortRows(rows, { key: "de", dir: 1 }, {}).map(p => p.de), ["Ärger", "Bahn", "Zug"]);
  const progress = { 1: { box: 10 }, 2: { box: 2 } };
  assert.deepEqual(sortRows(rows, { key: "box", dir: -1 }, progress).map(p => p.id), ["1", "2", "3"]);
});

test("filter: pages are clamped, size 0 shows everything", () => {
  const rows = [1, 2, 3, 4, 5];
  assert.deepEqual(pageOf(rows, 2, 2), { rows: [3, 4], page: 2, pages: 3 });
  assert.deepEqual(pageOf(rows, 9, 2), { rows: [5], page: 3, pages: 3 }); // past the end → last page
  assert.deepEqual(pageOf(rows, 1, 0), { rows, page: 1, pages: 1 });
  assert.deepEqual(pageOf([], 1, 25), { rows: [], page: 1, pages: 1 });
});

test("csv: header, CRLF, quoting of ; and quotes", () => {
  const out = toCsv([
    { en: "I need an income.", de: "Ich brauche ein Einkommen.", kontext: "das Einkommen" },
    { en: "roughly; a waste", de: 'bedeutet "so viel" wie', kontext: "" },
    { en: "x", de: "y" },
  ]);
  assert.equal(out,
    "English;German;Notes\r\n" +
    "I need an income.;Ich brauche ein Einkommen.;das Einkommen\r\n" +
    '"roughly; a waste";"bedeutet ""so viel"" wie";\r\n' +
    "x;y;\r\n");
});

test("prompts: teacher topic goes into Teil 2; examiner sees only labelled turns", () => {
  assert.match(partnerPrompt("2", { titel: "Minimalismus", impuls: "Macht weniger glücklich?" }), /Minimalismus.*Macht weniger glücklich\?/s);
  assert.doesNotMatch(partnerPrompt("1"), /meiner Lehrerin/);
  const exam = examinerPrompt("3", [{ role: "assistant", content: "Hallo" }, { role: "user", content: "Wir könnten feiern." }]);
  assert.match(exam, /max\. 30 Punkte/);
  assert.match(exam, /PARTNER: Hallo\nPRÜFLING: Wir könnten feiern\./);
});

import { youtubeId, sectionOf, cleanHighlights } from "../src/domain/material.js";
import { highlightPrompt } from "../src/domain/prompts.js";

test("material: youtube ids from every link shape, null for anything else", () => {
  const id = "dQw4w9WgXcQ";
  for (const url of [`https://www.youtube.com/watch?v=${id}&t=30s`, `https://youtu.be/${id}?si=x`, `https://m.youtube.com/shorts/${id}`,
    `https://www.youtube.com/embed/${id}`, `https://youtube.com/live/${id}`]) assert.equal(youtubeId(url), id, url);
  for (const bad of ["", "not a url", `https://evil.com/watch?v=${id}`, "https://youtube.com/watch?v=short", "javascript:alert(1)"]) assert.equal(youtubeId(bad), null, bad);
});

test("material: unknown section keys file under Allgemein; speaking parts map to trainer topics", () => {
  assert.equal(sectionOf("nope").key, "allgemein");
  assert.equal(sectionOf("sprechen2").thema, "TELC Sprechen Teil 2");
  assert.match(highlightPrompt(sectionOf("lesen"), ["Verben mit Präposition"]), /„Verben mit Präposition“/);
});

test("material: highlights are cleaned before they can be stored", () => {
  const out = cleanHighlights({ items: [
    { de: " die Bewerbung ", en: "application", kontext: "Ich schicke die Bewerbung.", struktur: "Nomen", lueke: "Bewerbung" },
    { de: "Die Bewerbung", en: "dup" },
    { de: "", en: "empty" },
    { de: "sich bewerben um", en: "to apply for", struktur: "Verben mit Präposition", lueke: "für" },
    { de: 42 }, null,
  ] }, ["Verben mit Präposition"]);
  assert.deepEqual(out, [
    { de: "die Bewerbung", en: "application", kontext: "Ich schicke die Bewerbung.", struktur: UNSORTED, lueke: "Bewerbung" },
    { de: "sich bewerben um", en: "to apply for", kontext: "", struktur: "Verben mit Präposition" },
  ]);
  assert.deepEqual(cleanHighlights("garbage", []), []);
});

import { cleanKnowledge, mergeKnowledge, scoreWriting, emptyLeitfaden } from "../src/domain/leitfaden.js";

test("leitfaden: Schreiben scoring follows the official telc rules", () => {
  assert.equal(scoreWriting({ I: "A", II: "A", III: "A", IV1: true, IV2: true }).punkte, 45); // A A A: no extras, already max
  assert.equal(scoreWriting({ I: "A", II: "B", III: "A", IV1: true, IV2: true }).punkte, (13 + 2) * 3);
  assert.equal(scoreWriting({ I: "A", II: "C", III: "A", IV1: true }).punkte, 11 * 3); // a C blocks extra points
  assert.equal(scoreWriting({ I: "D", II: "A", III: "A" }).punkte, 0); // D in Leitpunkte → 0
  assert.equal(scoreWriting({ I: "A", II: "A", III: "D" }).nullGewertet, true); // D in Richtigkeit → 0
  assert.equal(scoreWriting({ I: "B", II: "D", III: "B" }).punkte, 6 * 3); // D in II alone is not fatal
  assert.equal(scoreWriting({ I: "x", II: "A", III: "A" }).punkte, 0); // unknown grade counts as D
});

test("leitfaden: proposals are cleaned, merged without duplicates, sources recorded", () => {
  const picked = cleanKnowledge({ items: [
    { art: "tipp", text: " Zuerst alle vier Punkte nummerieren " },
    { art: "schritt", titel: "Einleitung", tun: "Bezug auf die Mail", redemittel: ["Danke für deine Mail!", 3] },
    { art: "redemittel", schritt: "einleitung", text: "Ich habe mich sehr über deine Nachricht gefreut." },
    { art: "redemittel", schritt: "", text: "Liebe Grüße" },
    { art: "quatsch", text: "x" }, { art: "tipp", text: "" },
  ] });
  assert.equal(picked.length, 4);
  const doc = mergeKnowledge({ ...emptyLeitfaden("schreiben"), tipps: [{ text: "zuerst alle vier punkte nummerieren", quelle: "alt" }] }, "schreiben", picked, "Video: Schreiben B1");
  assert.equal(doc.tipps.length, 1); // same tip, different case
  assert.deepEqual(doc.schritte.map(s => s.titel), ["Einleitung", "Weitere Redemittel"]);
  assert.deepEqual(doc.schritte[0].redemittel, ["Danke für deine Mail!", "Ich habe mich sehr über deine Nachricht gefreut."]);
  assert.deepEqual(doc.quellen, [{ titel: "Video: Schreiben B1" }]);
  const again = mergeKnowledge(doc, "schreiben", picked, "Video: Schreiben B1");
  assert.deepEqual(again, doc); // merging the same knowledge twice changes nothing
});

import { compareSpoken } from "../src/domain/phrases.js";

test("shadowing: spoken words are matched in order, case and punctuation ignored", () => {
  const r = compareSpoken("Der Verkehr verursacht viel Lärm.", "der verkehr macht viel lärm");
  assert.deepEqual(r.words.map(w => w.ok), [true, true, false, true, true]);
  assert.equal(r.words[4].word, "Lärm."); // the target keeps its own spelling
  assert.equal(r.score, 0.8);
  assert.equal(compareSpoken("Ich komme aus der Türkei.", "").score, 0);
  assert.equal(compareSpoken("Ich komme aus der Türkei.", "ich komme aus der türkei").score, 1);
  assert.deepEqual(compareSpoken("ja ja nein", "nein ja").words.map(w => w.ok).filter(Boolean).length, 1); // order matters
});

import { focusFor, focusOptions, focusQueue, inFocus, NO_FOCUS } from "../src/domain/focus.js";

test("focus: only today's, a node covers its subtree, picked phrases first, not-due ones pulled forward", () => {
  assert.deepEqual(focusFor({ day: "2026-11-30", struktur: ["Passiv"], thema: [] }, "2026-12-01"), NO_FOCUS);
  const f = focusFor({ day: "2026-12-01", struktur: ["Satz > Nebensatz"], thema: ["Gesundheit"] }, "2026-12-01");
  assert.deepEqual(f.funktion, [], "a focus stored before funktion existed");
  const p = (id, struktur, thema = "", funktion) => ({ id, struktur, thema, funktion });
  const phrases = [p("a", "Wort > Verb > Passiv"), p("b", "Satz > Nebensatz > kausal"), p("c", "Satz > Nebensatzkette"),
    p("d", "Wort > Verb > Modalverb", "Gesundheit"), p("e", "Satz > Nebensatz")];
  assert.deepEqual(phrases.map(x => inFocus(x, f)), [false, true, false, true, true]);
  const progress = { e: { box: 2, due: "2026-12-05" }, d: { box: 1, due: "2026-12-09" } };
  assert.deepEqual(focusQueue(phrases, progress, "2026-12-01", f).map(x => x.id), ["b", "e", "d", "a", "c"]);
  assert.deepEqual(focusQueue(phrases, progress, "2026-12-01", NO_FOCUS).map(x => x.id), ["a", "b", "c"]);
  progress.d.box = 3; // known (green), not due: not pulled forward
  assert.deepEqual(focusQueue(phrases, progress, "2026-12-01", f).map(x => x.id), ["b", "e", "a", "c"]);
  progress.d.box = 1;
  progress.e.last = "2026-12-01"; // rated today: not pulled forward again
  assert.deepEqual(focusQueue(phrases, progress, "2026-12-01", f).map(x => x.id), ["b", "d", "a", "c"]);
  const g = { ...NO_FOCUS, funktion: ["Bewertung und Kommentar"] };
  assert.ok(inFocus(p("x", "Wortschatz > Redemittel", "", "Bewertung und Kommentar > Meinung äußern"), g));
  assert.ok(!inFocus(p("y", "Wortschatz > Redemittel"), g));
  assert.deepEqual(focusOptions(phrases).struktur.map(n => n.key), ["Satz", "Satz > Nebensatz", "Satz > Nebensatz > kausal",
    "Satz > Nebensatzkette", "Wort", "Wort > Verb", "Wort > Verb > Modalverb", "Wort > Verb > Passiv"]);
});

import { ancestors, isUnder, migrate, nodes } from "../src/domain/struktur.js";

test("struktur: paths, subtrees and the move of old flat labels", () => {
  assert.deepEqual(ancestors("A > B > C"), ["A", "A > B", "A > B > C"]);
  assert.ok(isUnder("A > B > C", "A > B") && isUnder("A > B", "A > B") && !isUnder("A > BC", "A > B") && !isUnder(undefined, "A"));
  assert.deepEqual(nodes(["Wortschatz", "Wort > Verb > Passiv", "Wort > Adjektiv"]).map(n => n.key),
    ["Wort", "Wort > Adjektiv", "Wort > Verb", "Wort > Verb > Passiv", "Wortschatz"], "a subtree stays together");
  assert.deepEqual(nodes(["Wort > Verb", "", undefined]), [{ key: "Wort", label: "Wort", depth: 0 }, { key: "Wort > Verb", label: "Verb", depth: 1 }]);
  assert.deepEqual(migrate({ struktur: "Redemittel: Meinung äußern" }), { struktur: "Wortschatz > Redemittel", funktion: "Bewertung und Kommentar > Meinung äußern" });
  assert.deepEqual(migrate({ struktur: "Redemittel: unbekannt" }), { struktur: "Wortschatz > Redemittel" });
  const clause = de => migrate({ struktur: "Nebensätze: weil, dass, wenn, ob, damit", de }).struktur;
  assert.equal(clause("Auch wenn ich es nicht brauche, kaufe ich es."), "Satz > Nebensatz > konzessiv (obwohl, auch wenn)");
  assert.equal(clause("Ich lerne, weil ich hier arbeiten möchte."), "Satz > Nebensatz > kausal (weil, da)");
  assert.equal(clause("Wenn man keine Kompromisse machen möchte, …"), "Satz > Nebensatz > konditional (wenn, falls)");
  assert.equal(clause("Niemand sagt, was er haben möchte."), "Satz > Nebensatz > Inhaltssatz (dass, ob, w-Wort)");
  assert.equal(clause(undefined), "Satz > Nebensatz", "a grammar note has no sentence: the genus");
  assert.equal(migrate({ struktur: "Infinitiv mit zu / um … zu", de: "Ich nehme einen Kredit auf, um ein Haus zu kaufen." }).struktur, "Satz > Infinitivkonstruktion > um … zu (final)");
  assert.equal(migrate({ struktur: "Infinitiv mit zu / um … zu" }).struktur, "Satz > Infinitivkonstruktion");
  assert.equal(migrate({ struktur: "Passiv: werden + Partizip II" }).struktur, "Wort > Verb > Passiv");
  assert.equal(migrate({ struktur: "Wort > Verb > Passiv" }), null, "already migrated: nothing to do");
  assert.equal(migrate({ struktur: "Unsortiert" }), null);
  assert.equal(migrate({ struktur: "Etwas Neues" }), null, "unknown labels are left for Claude");
});

import { newPack, afterRating, keepIn } from "../src/domain/pack.js";

test("pack: rounds — every card once, then the hard ones, then those still hard", () => {
  let p = newPack(["a", "b", "c", "d"]);
  p = afterRating(p, "a", true);
  assert.deepEqual(p.todo, ["b", "c", "d", "a"]);
  p = afterRating(afterRating(afterRating(p, "b", false), "c", true), "d", false);
  assert.deepEqual(p.todo, ["a", "c"], "round 2: the hard ones, in the order they were missed");
  p = afterRating(afterRating(p, "a", false), "c", true);
  assert.deepEqual(p.todo, ["c"]);
  p = afterRating(p, "c", false);
  assert.deepEqual(p.todo, []);
  assert.equal(p.size, 4);
  assert.deepEqual(keepIn(newPack(["a", "b"]), new Set(["b"])).todo, ["b"]);
});

import { assignPacks, packSummary, packToPractise } from "../src/domain/pack.js";

test("fixed packs: stable numbers, removed cards leave a gap, new cards fill the last pack oldest first", () => {
  const ph = (id, datum) => ({ id, datum });
  const nine = Array.from({ length: 9 }, (_, i) => ph("p" + i, "2026-12-0" + (9 - i)));
  const packs = assignPacks([], nine);
  assert.equal(packs.length, 2);
  assert.deepEqual(packs[0], ["p8", "p7", "p6", "p5", "p4", "p3", "p2"]); // oldest first
  assert.equal(assignPacks(packs, nine), packs, "unchanged → same array");

  const later = [...nine.filter(p => p.id !== "p5"), ph("n1", "2026-12-20")];
  const next = assignPacks(packs, later);
  assert.deepEqual(next[0], ["p8", "p7", "p6", "p4", "p3", "p2"], "archived card leaves, pack 1 keeps its number");
  assert.deepEqual(next[1], ["p1", "p0", "n1"], "new card goes to the last pack");
});

test("pack summary and what a pack practises", () => {
  assert.equal(daysSince("2026-12-02", "2026-12-04"), 2);
  const progress = { a: { box: 3, due: "2026-12-10", last: "2026-12-03" }, b: { box: 1, due: "2026-12-04", last: "2026-12-02" } };
  assert.deepEqual(packSummary(["a", "b", "c"], progress, "2026-12-04"), { due: 2, boxes: [3, 1, 0], last: "2026-12-03" });
  assert.deepEqual(packToPractise(["a", "b", "c"], progress, "2026-12-04").todo, ["b", "c"]);
  assert.deepEqual(packToPractise(["a"], progress, "2026-12-04").todo, [], "nothing due: nothing to practise");
});

import { packGroups, nextPack } from "../src/domain/pack.js";

test("fixed packs: a full last pack makes new phrases open the next pack number", () => {
  const seven = Array.from({ length: 7 }, (_, i) => ({ id: "a" + i, datum: "2026-12-01" }));
  const packs = assignPacks([], seven);
  const more = assignPacks(packs, [...seven, { id: "b1", datum: "2026-12-05" }, { id: "b2", datum: "2026-12-05" }]);
  assert.deepEqual(more, [packs[0], ["b1", "b2"]]);
});

test("pack groups: focus, weak, long untouched, due, new and done, in that order of priority", () => {
  const day = "2026-12-10";
  const p = (box, due, last, wrong = 0) => ({ box, due, last, seen: 3, wrong });
  const progress = {
    w1: p(1, "2026-12-09", "2026-12-08", 1),                // got it wrong → weak
    s1: p(3, "2026-12-09", "2026-12-02"),                   // last practised 8 days ago → stale
    d1: p(2, "2026-12-10", "2026-12-09"), d2: p(2, "2026-12-10", "2026-12-09"), // due, recent
    x1: p(4, "2026-12-20", "2026-12-09"),                   // nothing due → done
    f1: p(3, "2026-12-20", "2026-12-09"),                   // in focus, not due
  };
  const packs = [["w1"], ["s1"], ["d1", "d2"], ["n1"], ["x1"], ["f1"]];
  const g = packGroups(packs, progress, day, new Set(["f1"]));
  const nos = k => g[k].map(s => s.no);
  assert.deepEqual([nos("focus"), nos("weak"), nos("stale"), nos("due"), nos("fresh"), nos("done")], [[6], [1], [2], [3], [4], [5]]);
  assert.equal(g.stale[0].since, 8);
  assert.equal(nextPack(g).no, 6);
  assert.equal(nextPack({ ...g, focus: [] }).no, 1);
});

import { classifyPrompt } from "../src/domain/prompts.js";
test("classifyPrompt: offers the existing labels and asks for JSON", () => {
  const p = classifyPrompt("Ich gehe zum Arzt.", "", ["Wort > Verb > Valenz > mit Präposition"], ["Informationsaustausch > Fragen stellen"], ["Alltag"]);
  assert.match(p, /- Wort > Verb > Valenz > mit Präposition/);
  assert.match(p, /- Informationsaustausch > Fragen stellen/);
  assert.match(p, /"funktion"/);
  assert.match(p, /- Alltag/);
  assert.match(p, /"struktur"/);
  assert.match(classifyPrompt("x", "", [], [], []), /noch keine/);
});

// Verwalten: the regression where "select all, filter to today, Behalten" changed every phrase.
const day = "2026-12-05";
const book = [
  ...["o1", "o2", "o3", "o4", "o5"].map(id => ({ id, de: id, datum: "2026-11-20", status: "neu" })),
  ...["n1", "n2", "n3"].map(id => ({ id, de: id, datum: day, status: "neu" })),
];
const view = (f, page = 1, size = 50) => pageOf(sortRows(book.filter(p => matches(p, { ...EMPTY_FILTER, ...f }, {})), { key: "datum", dir: -1 }, {}), page, size);

test("verwalten: Nur heute (from = to = today) keeps only today's phrases", () => {
  assert.deepEqual(view({ from: day, to: day }).rows.map(p => p.id), ["n1", "n2", "n3"]);
  assert.deepEqual(view({ from: day }).rows.map(p => p.id), ["n1", "n2", "n3"]);
  assert.deepEqual(view({ to: "2026-11-30" }).rows.map(p => p.id), ["o1", "o2", "o3", "o4", "o5"]);
});

test("verwalten: ticking all, then filtering to today, targets today's rows only", () => {
  let selected = toggleAll(new Set(), view({}).rows, true);
  assert.equal(selected.size, 8);
  selected = visibleSelection(selected, view({ from: day, to: day }).rows); // what draw() does after the filter
  assert.deepEqual([...selected].sort(), ["n1", "n2", "n3"]);
});

test("verwalten: the header checkbox ticks this page only, and another page drops the selection", () => {
  const page1 = view({}, 1, 3).rows;
  let selected = toggleAll(new Set(), page1, true);
  assert.deepEqual([...selected], page1.map(p => p.id));
  assert.equal(visibleSelection(selected, view({}, 2, 3).rows).size, 0);
  assert.equal(toggleAll(selected, page1, false).size, 0);
});

test("verwalten: a selection never includes rows hidden by a filter", () => {
  const selected = new Set(["o1", "n1"]);
  assert.deepEqual([...visibleSelection(selected, view({ q: "n1" }).rows)], ["n1"]);
  assert.equal(visibleSelection(selected, view({ status: "archiv" }).rows).size, 0);
});
