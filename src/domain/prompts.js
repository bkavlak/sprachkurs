/**
 * Everything the app asks Claude, in one place. Each call to Claude is memoryless,
 * so every prompt carries its full instructions and the expected answer format.
 */

const describe = p =>
  `Satz: "${p.de}"${p.en ? ` (Bedeutung: ${p.en})` : ""}\nStruktur: ${p.struktur || "?"}${p.kontext ? `\nVerwendung laut Lehrerin: ${p.kontext}` : ""}`;

/** Asks for `{situation, frage, tipp_en}`: a new everyday situation that calls for the phrase's structure. */
export const newContextPrompt = p =>
  `Du bist eine geduldige Deutschlehrerin (Niveau B1). Der Lernende übt diesen Satz und seine Struktur:\n${describe(p)}\n\n` +
  `Erfinde EINE neue, alltägliche Situation in einem ANDEREN Kontext als der Originalsatz und stelle eine Frage auf Deutsch, auf die man natürlich mit derselben Struktur antwortet. B1-Wortschatz, höchstens zwei Sätze. Variiere die Themen (Arbeit, Wohnung, Arzt, Reisen, Freizeit, Behörden, Familie, Einkaufen).\n` +
  `Antworte nur mit JSON: {"situation": "kurze Beschreibung auf Deutsch", "frage": "die Frage an den Lernenden", "tipp_en": "short English hint which structure to use"}`;

/** Asks for `{ok, korrigiert, feedback_en, muster}` on the learner's answer to a generated situation. */
export const correctionPrompt = (p, { situation, frage }, answer) =>
  `Du korrigierst einen Deutschlernenden (B1, Muttersprache Türkisch, spricht Englisch).\n${describe(p)}\nSituation: ${situation}\nFrage: ${frage}\nAntwort des Lernenden: "${answer}"\n\n` +
  `Prüfe Grammatik, Wortstellung, Wortwahl und ob die Zielstruktur passend benutzt wurde.\n` +
  `Antworte nur mit JSON: {"ok": true wenn verständlich und Zielstruktur korrekt benutzt, sonst false, "korrigiert": "die korrigierte Antwort, möglichst nah am Original", "feedback_en": "1-3 short English sentences: what was wrong and the rule behind it, or what was good", "muster": "eine natürliche Musterantwort auf B1-Niveau"}`;

/** The three parts of the telc B1 oral exam: what the learner sees, and how Claude plays the partner. */
export const TELC_PARTS = {
  1: {
    maxPoints: 15,
    desc: "Kontaktaufnahme (15 P., ca. 3 Min.): Ihr lernt euch in einem lockeren Gespräch kennen — Name, Herkunft, Wohnen, Familie, wo du Deutsch gelernt hast, Beruf, Sprachen — und stellt einander Fragen. Die Prüfer können z. B. nach Wochenende oder Hobbys fragen.",
    partner: "Wir simulieren telc Deutsch B1, mündliche Prüfung Teil 1 (Kontaktaufnahme). Du bist mein Prüfungspartner (ein anderer Teilnehmer, nicht der Prüfer). Stell dich kurz vor und stelle mir dann jeweils EINE Frage (Name, Herkunft, Wohnort, Beruf/Ausbildung, Familie, Sprachen, Hobbys, Pläne). Reagiere natürlich auf meine Antworten und erzähle auch ein bisschen von dir, damit ich zurückfragen kann.",
  },
  2: {
    maxPoints: 30,
    desc: "Gespräch über ein Thema (30 P., ca. 6 Min.): Ihr habt unterschiedliche Informationen zum selben Thema (z. B. Aussagen von Personen aus einer Zeitschrift). Berichte kurz, was in deinem Text steht, dann unterhaltet euch: eigene Erfahrungen, Meinung, Fragen stellen, auf Fragen reagieren.",
    partner: "Wir simulieren telc Deutsch B1, mündliche Prüfung Teil 2 (Gespräch über ein Thema). Wähle ein typisches B1-Thema (z. B. Homeoffice, Smartphones bei Kindern, Leben auf dem Land, Online-Shopping, Ehrenamt). Beginne so: Nenne das Thema und fasse in 3-4 Sätzen 'deinen' kurzen Zeitungstext zusammen (eine Seite der Meinung). Bitte mich dann, meinen Standpunkt und meine Erfahrungen zu erzählen. Danach diskutieren wir: frag nach, widersprich manchmal höflich, frag nach der Situation in der Türkei.",
  },
  3: {
    maxPoints: 30,
    desc: "Gemeinsam etwas planen (30 P., ca. 6 Min.): Ihr plant zusammen etwas (Feier, Ausflug, Besuch) anhand von Leitpunkten. Ideen vortragen und begründen, auf die Vorschläge des Partners reagieren, klären wer was macht, auf einen gemeinsamen Plan einigen.",
    partner: "Wir simulieren telc Deutsch B1, mündliche Prüfung Teil 3 (Gemeinsam etwas planen). Wähle eine typische Aufgabe (z. B. Abschiedsfeier für eine Kollegin, Ausflug mit dem Deutschkurs, Besuch bei einem kranken Freund) und nenne 4-5 Planungspunkte (Wann? Wo? Essen/Getränke? Geschenk? Wer macht was?). Dann plane mit mir: mach Vorschläge, reagiere auf meine, lehne manchmal höflich ab und schlage Alternativen vor, damit ich zustimmen/ablehnen/begründen üben muss.",
  },
};

const PARTNER_RULES = "\n\nRegeln: Sprich nur Deutsch auf B1-Niveau, kurze Beiträge (1-3 Sätze), immer nur ein Schritt. Korrigiere mich während des Gesprächs NICHT. Beginne jetzt.";

/** Opening instruction for the exam partner; `topic` (`{titel, impuls}`, from the teacher or a book) replaces
 * Claude's own choice of topic (Teil 2) or planning task (Teil 3). */
export const partnerPrompt = (part, topic) =>
  TELC_PARTS[part].partner +
  (topic ? `\n\nNimm GENAU diese Aufgabe statt einer eigenen: „${topic.titel}“. ${topic.impuls}` +
    (part === "2" ? "\nWenn das Material Text A und Text B nennt: Ich habe Text A, du vertrittst Text B." : "") : "") +
  PARTNER_RULES;

/** Asks for a short English evaluation of the learner's turns against the telc criteria. */
export const examinerPrompt = (part, turns) => {
  const transcript = turns.map(t => (t.role === "user" ? "PRÜFLING: " : "PARTNER: ") + t.content).join("\n");
  const scale = part === "1" ? "A 4 · B 3 · C 1 · D 0" : "A 8 · B 6 · C 2 · D 0";
  return `Du bist telc-Prüferin für Deutsch B1. Bewerte NUR die Beiträge des PRÜFLINGS in diesem Gespräch (Sprechen Teil ${part}, max. ${TELC_PARTS[part].maxPoints} Punkte) nach den offiziellen telc-Kriterien, jeweils Note A–D (${scale} Punkte):\n` +
    `I Ausdrucksfähigkeit (inhalts- und rollenbezogene Ausdrucksweise, Wortschatz, Sprechabsicht erreicht)\nII Aufgabenbewältigung (Gesprächsbeteiligung, Diskurs- und Kompensationsstrategien, Flüssigkeit)\nIII Formale Richtigkeit (Syntax, Morphologie)\n` +
    `IV Aussprache und Intonation kannst du im Text nicht beurteilen: lass sie weg und sag das.\nNachfragen und gegenseitige Hilfe zählen positiv; auswendig gelernte, abgelesene Beiträge negativ.\n\n${transcript}\n\n` +
    `Antworte knapp auf Englisch: Note und Punkte für I–III mit je einem Satz Begründung, die 3 wichtigsten Fehler mit Korrektur (Deutsch) und Regel, welcher Schritt der Aufgabe gefehlt hat, und 3 Redemittel, die die Antwort besser gemacht hätten (Deutsch).`;
};

/** Asks for `{items: [{de, en, kontext, struktur, lueke}]}`: the words a learner highlighted on a photographed
 * book page. `strukturen` are the existing grammar groups, so new items land in one of them. */
export const highlightPrompt = (section, strukturen) =>
  `Das Bild ist ein Foto aus einem Übungsbuch für die telc-Prüfung Deutsch B1 (Teil: ${section.label}). Der Lernende hat einzelne Wörter oder Ausdrücke markiert: mit Textmarker, unterstrichen oder eingekreist.\n` +
  `Schreibe NUR die markierten Stellen ab, nichts anderes, und lass unsichere Stellen weg statt zu raten. Gibt es keine Markierungen, gib eine leere Liste zurück.\n` +
  `Für jede Markierung:\n- "de": der markierte Ausdruck, Nomen mit Artikel (z. B. „die Bewerbung“), Verben im Infinitiv, feste Wendungen vollständig\n- "en": kurze englische Bedeutung\n- "kontext": der Satz von der Seite, in dem er steht (wörtlich abgeschrieben), sonst ""\n- "struktur": die passendste dieser Gruppen, sonst "Unsortiert": ${strukturen.map(s => `„${s}“`).join(", ") || "(keine)"}\n- "lueke": ein Wort aus "de", das man in einer Lückenübung abfragen sollte, sonst ""\n\n` +
  `Antworte nur mit JSON: {"items": [{"de": "...", "en": "...", "kontext": "...", "struktur": "...", "lueke": "..."}]}`;

/** Asks for an exam-style Schreiben task: `{situation, mail, leitpunkte: [4], register: "du"|"Sie"}`. */
export const writingTaskPrompt = () =>
  `Erstelle eine Schreibaufgabe wie in telc Deutsch B1, Schriftlicher Ausdruck (30 Minuten): eine kurze E-Mail oder ein Brief, den der Lernende bekommen hat (halbformell oder persönlich, 60-100 Wörter, Alltag, Arbeit, Wohnen, Kurs, Freizeit), und genau VIER Leitpunkte, auf die er antworten soll (z. B. sich bedanken, etwas berichten, einen Vorschlag machen, um etwas bitten, einladen, eine Frage stellen). Variiere die Situation.\n` +
  `Antworte nur mit JSON: {"situation": "ein Satz, wer schreibt und warum", "mail": "der Text der erhaltenen Mail mit Anrede und Gruß", "leitpunkte": ["...", "...", "...", "..."], "register": "du" oder "Sie"}`;

/** Asks for the official telc grading of a Schreiben answer: grades A–D for I–III, the two extra-point
 * judgements, per-Leitpunkt feedback, the main errors and an improved version. Points are computed by the app. */
export const writingGradePrompt = (task, answer) =>
  `Du bist telc-Bewerterin für Deutsch B1, Schriftlicher Ausdruck. Aufgabe:\nSituation: ${task.situation}\nErhaltene Mail:\n${task.mail}\nLeitpunkte:\n${task.leitpunkte.map((l, i) => `${i + 1}. ${l}`).join("\n")}\nRegister: ${task.register}\n\nAntwort des Lernenden (Muttersprache Türkisch):\n"""${answer}"""\n\n` +
  `Bewerte streng nach den offiziellen Kriterien, jeweils Note A, B, C oder D:\n` +
  `I Berücksichtigung der Leitpunkte: A alle vier inhaltlich angemessen bearbeitet, B drei, C zwei, D einer oder keiner.\n` +
  `II Kommunikative Gestaltung: sinnvolle Anordnung der Leitpunkte, Verknüpfung der Sätze, inhalts- und adressatenbezogene Ausdrucksweise, Adressatenbezug (Datum, Anrede, Gruß). A voll angemessen, B im Großen und Ganzen, C kaum noch akzeptabel, D nicht ausreichend.\n` +
  `III Formale Richtigkeit (Syntax, Morphologie, Orthografie): A keine oder vereinzelte Fehler, B Fehler beeinträchtigen das Verständnis nicht, C Fehler an zentralen Stellen beeinträchtigen das Verständnis erheblich, D kaum noch verständlich.\n` +
  `IV1: überdurchschnittliche sprachliche Vielfalt (Wortschatz, Strukturen)? IV2: überdurchschnittlicher Umfang (inhaltliche Gestaltung)?\n\n` +
  `Antworte nur mit JSON: {"I": "A-D", "II": "A-D", "III": "A-D", "IV1": true/false, "IV2": true/false, "begruendung": {"I": "1 Satz Englisch", "II": "1 Satz Englisch", "III": "1 Satz Englisch"}, "leitpunkte": [{"punkt": "...", "erfuellt": true/false, "kommentar": "kurz, Englisch"}], "fehler": [{"falsch": "...", "richtig": "...", "regel": "kurz, Englisch"}], "verbessert": "die Mail korrigiert und leicht verbessert, gleiche Länge, B1"}`;

/** Asks what a source (a video transcript or a photographed page) teaches about passing one exam part:
 * tips, steps and Redemittel, as `{items: [{art, ...}]}` (see domain/leitfaden.js). */
export const knowledgePrompt = (section, schritte, what) =>
  `Hier ist ${what} zur Vorbereitung auf telc Deutsch B1, Prüfungsteil: ${section.label}. Sammle daraus NUR das, was hilft, diesen Teil zu bestehen:\n` +
  `- "tipp": eine konkrete Prüfungsstrategie oder Regel (z. B. Zeiteinteilung, was Prüfer erwarten, typische Fehler), ein Satz auf Deutsch\n` +
  `- "schritt": ein Schritt im Ablauf/der Struktur der Aufgabe, mit "titel", "tun" (was man in diesem Schritt macht) und "redemittel" (Liste typischer Sätze)\n` +
  `- "redemittel": ein nützlicher Satz oder eine Wendung für einen Schritt; "schritt" ist der passende Titel aus dieser Liste, sonst ein neuer kurzer Titel: ${schritte.map(s => `„${s}“`).join(", ") || "(noch keine Schritte)"}\n` +
  `Nichts erfinden, nichts Allgemeines ohne Prüfungsbezug, Redemittel wörtlich und korrekt (Fehler in der Quelle korrigieren). Keine Duplikate.\n` +
  `Antworte nur mit JSON: {"items": [{"art": "tipp", "text": "..."}, {"art": "schritt", "titel": "...", "tun": "...", "redemittel": ["..."]}, {"art": "redemittel", "schritt": "...", "text": "..."}]}`;

/** Asks for `{urteil, erklaerung_en}` on a wrong cloze answer: `urteil` is "passt" when the learner's word also
 * works in this sentence (synonym, other correct form, fits the situation), "falsch" otherwise. */
export const clozeCheckPrompt = (p, word, answer) =>
  `Lückenübung für einen Deutschlernenden (B1, Muttersprache Türkisch, spricht Englisch).\n${describe(p)}\n` +
  `Gesuchtes Wort in der Lücke: "${word}". Der Lernende hat geschrieben: "${answer}".\n\n` +
  `Entscheide, ob der Satz mit dem Wort des Lernenden auch korrekt und natürlich ist (Synonym, andere richtige Form, passt zur Situation). Tippfehler, falsche Endung, falscher Kasus oder falsche Wortstellung sind "falsch".\n` +
  `Antworte nur mit JSON: {"urteil": "passt" oder "falsch", "erklaerung_en": "1-2 short English sentences: why it also works (and any nuance vs. the original), or what is wrong and the rule behind it"}`;

/** Asks for `{urteil, uebersetzung_en, aussprache_en}` on a spoken flashcard answer. Claude gets only the speech
 * recogniser's text, never audio, so pronunciation is judged from words that were heard as something else. */
export const spokenCheckPrompt = (p, said) =>
  `Karteikarte für einen Deutschlernenden (B1, Muttersprache Türkisch, spricht Englisch): Er sieht die englische Bedeutung und spricht den deutschen Satz. Seine Stimme wurde per Spracherkennung in Text umgewandelt (du bekommst keine Audiodaten).\n${describe(p)}\n` +
  `Von der Spracherkennung gehört: "${said}"\n\n` +
  `1) Übersetzung: Ist das Gesagte eine korrekte, natürliche deutsche Wiedergabe der Bedeutung, auch wenn anders formuliert als der Satz? Kleine Abweichungen der Spracherkennung (Groß-/Kleinschreibung, Satzzeichen, Zahlen als Ziffern) zählen nicht.\n` +
  `2) Aussprache: Welche Wörter wurden wahrscheinlich falsch verstanden, weil sie ähnlich klingen (Hinweis auf die Aussprache), und wie spricht man sie richtig? Wenn alles erkannt wurde, sag das.\n` +
  `Antworte nur mit JSON: {"urteil": "richtig" (wie der Satz) oder "passt" (andere, aber korrekte Formulierung) oder "falsch", "uebersetzung_en": "1-2 short English sentences: what differs and the rule, or confirm it is correct", "aussprache_en": "1 short English sentence on pronunciation, naming the German words"}`;

/** Same check for a typed card (TELC Schreiben): spelling, capitals and punctuation count here. */
export const writtenCheckPrompt = (p, typed) =>
  `Karteikarte für einen Deutschlernenden (B1, Muttersprache Türkisch, spricht Englisch): Er sieht die englische Bedeutung und schreibt den deutschen Satz für die schriftliche telc-Prüfung (E-Mail/Brief).\n${describe(p)}\n` +
  `Geschrieben: "${typed}"\n\n` +
  `1) Übersetzung: Ist das Geschriebene eine korrekte, natürliche deutsche Wiedergabe der Bedeutung, auch wenn anders formuliert als der Satz? "…" im Satz ist eine Lücke, die der Lernende frei füllen darf.\n` +
  `2) Schreibung: Rechtschreibung, Groß-/Kleinschreibung, Umlaute, Kommas. Nenne die Fehler, oder bestätige, dass alles stimmt.\n` +
  `Antworte nur mit JSON: {"urteil": "richtig" (wie der Satz) oder "passt" (andere, aber korrekte Formulierung) oder "falsch", "uebersetzung_en": "1-2 short English sentences: what differs and the rule, or confirm it is correct", "schreibung_en": "1 short English sentence on spelling, capitals and commas, naming the German words"}`;

/**
 * Asks for `{en, struktur, thema, kontext}` for a sentence the learner is adding, reusing the learner's
 * existing labels where one fits, so new phrases join their groups instead of creating near-duplicates.
 */
export const classifyPrompt = (de, en, strukturen, themen) =>
  `Du ordnest einen deutschen Satz für einen Deutschlernenden (B1, Muttersprache Türkisch, spricht Englisch) ein.\n` +
  `Satz: "${de}"${en ? `\nBedeutung laut Lernendem: ${en}` : ""}\n\n` +
  `Vorhandene Strukturen (bevorzugen, wörtlich übernehmen):\n${strukturen.map(s => "- " + s).join("\n") || "- (noch keine)"}\n` +
  `Vorhandene Themen (bevorzugen, wörtlich übernehmen):\n${themen.map(s => "- " + s).join("\n") || "- (noch keine)"}\n\n` +
  `struktur: die Grammatik- oder Redemittel-Gruppe, die man an diesem Satz lernt. Passt keine vorhandene, erfinde eine im Format "Kategorie: Unterkategorie" (z. B. "Konjunktiv II: höfliche Bitte", "Redemittel: Meinung äußern").\n` +
  `thema: das Alltagsthema (ein Wort oder kurz). Ist es typisch für die mündliche telc-Prüfung, nimm "TELC Sprechen Teil 1|2|3" (1 = sich vorstellen, 2 = über ein Thema sprechen, 3 = gemeinsam etwas planen).\n` +
  `kontext: auf Deutsch, höchstens ein Satz: wann man diesen Satz benutzt, z. B. „wenn man höflich um Hilfe bittet“.\n` +
  `en: eine natürliche englische Übersetzung.\n` +
  `Antworte nur mit JSON: {"en": "...", "struktur": "...", "thema": "...", "kontext": "..."}`;

/** Asks for `{muster: [{woerter, muster, art, erklaerung_en, lemma}]}`: the grammar patterns at work in the sentence
 * (Rektion, reflexive verbs, prepositions with a case, word order …), each with the exact words that carry it. */
export const patternPrompt = p =>
  `Analysiere für einen Deutschlernenden (B1, Muttersprache Türkisch, spricht Englisch) die sprachlichen Muster in diesem Satz:\n${describe(p)}\n\n` +
  `Nenne die 1-4 wichtigsten Muster, die man an diesem Satz lernen kann, so wie DWDS und Duden sie angeben: Valenz/Rektion von Verben, Nomen und Adjektiven (z. B. „helfen + Dat.“, „sich freuen auf + Akk.“, „Angst haben vor + Dat.“), reflexive Verben, trennbare Verben, Präpositionen mit Kasus, Wortstellung (Nebensatz: Verb am Ende), Konjunktiv, Passiv, feste Wendungen.\n` +
  `Für jedes Muster:\n- "woerter": die Wörter GENAU so, wie sie im Satz stehen (einzelne Wörter, keine Wortgruppen), die das Muster tragen, z. B. ["freue", "mich", "auf"]\n- "muster": die Formel im Wörterbuchstil, z. B. "sich freuen auf + Akk."\n- "art": die Art auf Deutsch, z. B. "reflexives Verb mit Präposition"\n- "erklaerung_en": 1 short English sentence: how it works in this sentence\n- "lemma": die Grundform zum Nachschlagen im Wörterbuch (z. B. "freuen", "Angst", "weil"), ohne „sich“\n` +
  `Nur sichere Angaben; was im Wörterbuch anders steht, lieber weglassen.\n` +
  `Antworte nur mit JSON: {"muster": [{"woerter": ["..."], "muster": "...", "art": "...", "erklaerung_en": "...", "lemma": "..."}]}`;
