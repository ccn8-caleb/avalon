// Word lists the engine leans on. wink-nlp gives coarse UD tags and lemmas only, so
// verb forms (past vs past participle…) and a few role decisions need these.

// Irregular verbs: "base past participle" entries separated by '|' or new lines;
// alternative forms joined with '/'.
const IRREGULAR_LIST = `
arise arose arisen|awake awoke awoken|be was/were been|bear bore borne/born|beat beat beaten|become became become
begin began begun|bend bent bent|bet bet bet|bind bound bound|bite bit bitten|bleed bled bled|blow blew blown
break broke broken|breed bred bred|bring brought brought|broadcast broadcast broadcast|build built built
burn burnt/burned burnt/burned|burst burst burst|buy bought bought|cast cast cast|catch caught caught
choose chose chosen|cling clung clung|come came come|cost cost cost|creep crept crept|cut cut cut|deal dealt dealt
dig dug dug|do did done|draw drew drawn|dream dreamt/dreamed dreamt/dreamed|drink drank drunk|drive drove driven
eat ate eaten|fall fell fallen|feed fed fed|feel felt felt|fight fought fought|find found found|flee fled fled
fling flung flung|fly flew flown|forbid forbade forbidden|forecast forecast forecast|forget forgot forgotten
forgive forgave forgiven|freeze froze frozen|get got got/gotten|give gave given|go went gone|grind ground ground
grow grew grown|hang hung hung|have had had|hear heard heard|hide hid hidden|hit hit hit|hold held held|hurt hurt hurt
keep kept kept|kneel knelt knelt|know knew known|lay laid laid|lead led led|lean leant/leaned leant/leaned
leap leapt/leaped leapt/leaped|learn learnt/learned learnt/learned|leave left left|lend lent lent|let let let
lie lay lain|light lit/lighted lit/lighted|lose lost lost|make made made|mean meant meant|meet met met
mislead misled misled|mistake mistook mistaken|misunderstand misunderstood misunderstood|overcome overcame overcome
oversleep overslept overslept|overtake overtook overtaken|pay paid paid|prove proved proven/proved|put put put
quit quit quit|read read read|ride rode ridden|ring rang rung|rise rose risen|run ran run|say said said|see saw seen
seek sought sought|sell sold sold|send sent sent|set set set|sew sewed sewn/sewed|shake shook shaken|shed shed shed
shine shone shone|shoot shot shot|show showed shown/showed|shrink shrank shrunk|shut shut shut|sing sang sung
sink sank sunk|sit sat sat|sleep slept slept|slide slid slid|smell smelt/smelled smelt/smelled|speak spoke spoken
speed sped sped|spell spelt/spelled spelt/spelled|spend spent spent|spill spilt/spilled spilt/spilled|spin spun spun
spit spat spat|split split split|spoil spoilt/spoiled spoilt/spoiled|spread spread spread|spring sprang sprung
stand stood stood|steal stole stolen|stick stuck stuck|sting stung stung|stink stank stunk|strike struck struck
strive strove striven|swear swore sworn|sweep swept swept|swell swelled swollen|swim swam swum|swing swung swung
take took taken|teach taught taught|tear tore torn|tell told told|think thought thought|throw threw thrown
understand understood understood|undertake undertook undertaken|upset upset upset|wake woke woken|wear wore worn
weave wove woven|weep wept wept|win won won|wind wound wound|withdraw withdrew withdrawn|write wrote written
`;

export const IRREGULAR = new Map();
for (const entry of IRREGULAR_LIST.trim().split(/\s*[|\n]\s*/)) {
  const [base, past, pp] = entry.split(' ');
  IRREGULAR.set(base, { past: past.split('/'), pp: pp.split('/') });
}

export const MODALS = new Set(['can', 'could', 'will', 'would', 'shall', 'should', 'may', 'might', 'must', 'ought']);

// Verbs that link a subject to a description (a complement, not an object).
export const LINKING = new Set(['be', 'become', 'seem', 'appear', 'remain', 'stay', 'look', 'sound', 'feel', 'taste', 'smell', 'grow', 'turn', 'prove', 'keep', 'get']);

// Verbs whose following clause is what is said, thought or known ("I think [he left]").
export const REPORTING = new Set(['say', 'think', 'believe', 'know', 'hope', 'feel', 'tell', 'hear', 'see', 'suppose', 'guess', 'expect', 'realize', 'realise', 'notice', 'remember', 'forget', 'understand', 'wish', 'explain', 'mean', 'show', 'claim', 'suggest', 'decide', 'agree', 'promise', 'doubt', 'wonder', 'learn', 'admit', 'deny', 'insist', 'report', 'announce', 'reply', 'answer', 'ask', 'imagine', 'fear', 'find', 'argue', 'warn', 'assume', 'predict', 'prove', 'recommend']);

// Verbs taking two objects (give [me] [a book]).
export const DITRANSITIVE = new Set(['give', 'send', 'show', 'tell', 'buy', 'bring', 'lend', 'offer', 'pass', 'pay', 'teach', 'write', 'sell', 'hand', 'owe', 'promise', 'make', 'cook', 'get', 'ask', 'find', 'leave', 'read', 'throw', 'wish', 'cost', 'save', 'allow', 'award', 'charge']);
// Verbs with an object plus a complement describing it (call [him] [Bob]).
export const OBJECT_COMPLEMENT = new Set(['call', 'name', 'elect', 'consider', 'make', 'keep', 'find', 'leave', 'paint', 'appoint', 'declare', 'think', 'believe', 'prove', 'want', 'like', 'get', 'drive', 'turn']);

// Time words: a noun phrase built on one of these is "when", not "where".
export const TIME_WORDS = new Set(
  `time moment morning afternoon evening night day week weekend month year decade century hour minute second
  today tonight tomorrow yesterday now then noon midnight dawn dusk season spring summer autumn fall winter
  monday tuesday wednesday thursday friday saturday sunday january february march april may june july august
  september october november december christmas easter birthday holiday holidays vacation past future present
  beginning end period age era o'clock childhood semester term weekday lifetime`.split(/\s+/)
);

// Sentence-level linking adverbs ("However, …").
export const LINKING_ADVERBS = new Set(
  `however therefore moreover furthermore nevertheless nonetheless consequently thus hence besides meanwhile
  otherwise instead also still then finally firstly secondly thirdly lastly first second third next afterwards
  similarly likewise accordingly indeed actually anyway incidentally alternatively additionally conversely
  overall ultimately subsequently admittedly unfortunately fortunately surprisingly naturally clearly obviously
  basically essentially namely specifically generally`.split(/\s+/)
);

// Subordinating words that open a clause, with what they mean.
export const SUBORDINATORS = {
  because: { ja: '理由（〜なので）', en: 'reason: because' },
  since: { ja: '理由・起点（〜なので／〜以来）', en: 'reason or starting time: since' },
  as: { ja: '理由・時・様態（〜なので／〜とき／〜ように）', en: 'reason, time or manner: as' },
  if: { ja: '条件（もし〜なら）', en: 'condition: if' },
  unless: { ja: '否定の条件（〜しない限り）', en: 'negative condition: unless' },
  when: { ja: '時（〜するとき）', en: 'time: when' },
  whenever: { ja: '時（〜するたびに）', en: 'time: whenever' },
  while: { ja: '同時・対比（〜する間／〜なのに）', en: 'at the same time, or contrast: while' },
  whilst: { ja: '同時・対比（〜する間）', en: 'at the same time, or contrast: whilst' },
  before: { ja: '時（〜する前に）', en: 'time: before' },
  after: { ja: '時（〜した後で）', en: 'time: after' },
  until: { ja: '時（〜するまで）', en: 'time: until' },
  till: { ja: '時（〜するまで）', en: 'time: till' },
  once: { ja: '時・条件（いったん〜すると）', en: 'time or condition: once' },
  although: { ja: '譲歩（〜だけれども）', en: 'concession: although' },
  though: { ja: '譲歩（〜だけれども）', en: 'concession: though' },
  whereas: { ja: '対比（〜であるのに対して）', en: 'contrast: whereas' },
  whether: { ja: '〜かどうか', en: 'whether (or not)' },
  that: { ja: '内容を導く（〜ということ）', en: 'that: introduces what is said, thought or known' },
  so: { ja: '結果・目的（それで／〜するように）', en: 'result or purpose: so (that)' },
  than: { ja: '比較（〜より）', en: 'comparison: than' },
  lest: { ja: '〜しないように', en: 'purpose: lest (so that … not)' },
  wherever: { ja: '場所（どこで〜しても）', en: 'place: wherever' },
  where: { ja: '場所（〜するところで）', en: 'place: where' },
  like: { ja: '様態（〜のように）', en: 'manner: like (as if)' },
  whatever: { ja: '譲歩（何が〜しても）', en: 'concession: no matter what' },
  whoever: { ja: '譲歩（誰が〜しても）', en: 'concession: no matter who' },
  whichever: { ja: '譲歩（どちらが〜しても）', en: 'concession: no matter which' },
};

export const WH_WORDS = new Set(['what', 'who', 'whom', 'whose', 'which', 'where', 'when', 'why', 'how', 'whatever', 'whoever', 'whichever']);
export const RELATIVES = new Set(['who', 'whom', 'whose', 'which', 'that', 'where', 'when', 'why']);

// Particles that combine with a verb into a phrasal verb (give up, find out).
export const PHRASAL_PARTICLES = new Set(['up', 'out', 'off', 'down', 'away', 'back', 'over', 'on', 'in', 'around', 'about', 'through', 'along', 'apart', 'aside', 'forward', 'together', 'by']);
// Common phrasal verbs: "give up" counts even when followed by a noun phrase
// ("pick up the book"); other verb + particle pairs only when nothing follows.
export const PHRASAL_VERBS = new Set(
  `give up|give in|give back|give away|pick up|put on|put off|put out|put away|put up|put down|take off|take on|take up|take over|take out|take back|turn on|turn off|turn up|turn down|turn out|turn over|turn around|look up|look after|look for|look out|look over|find out|figure out|carry on|carry out|go on|go out|go back|go away|go over|go up|go down|go off|come back|come in|come on|come out|come up|come over|come along|come across|get up|get on|get off|get out|get back|get over|get along|get by|get away|set up|set off|set out|break down|break up|break out|break in|bring up|bring back|bring about|call off|call back|call up|check in|check out|cut off|cut down|drop off|drop out|fill in|fill out|fill up|grow up|hang up|hang out|hold on|hold up|keep on|keep up|let down|log in|log out|make up|make out|move on|move in|move out|pass out|pay back|pay off|point out|run out|run away|run into|show up|show off|shut down|sit down|stand up|stay up|switch on|switch off|throw away|throw out|try on|try out|wake up|work out|write down|sort out|clean up|calm down|cheer up|back up|end up|catch up|sign up|warm up|wash up|line up|mix up|heat up|slow down|speed up|look forward`.split('|')
);

// Verbs completed by a phrase with a particular preposition: look [for my keys],
// listen [to music]. The phrase isn't a purpose, direction or place. (about, with and
// from keep their own roles: think about, deal with and recover from read right as they are.)
export const VERB_PREPS = new Map(
  Object.entries({
    look: 'for at', wait: 'for', search: 'for', ask: 'for', apply: 'for', pay: 'for', care: 'for', vote: 'for', hope: 'for', long: 'for', account: 'for', stand: 'for',
    listen: 'to', belong: 'to', happen: 'to', object: 'to', reply: 'to', respond: 'to', refer: 'to', apologise: 'to for', apologize: 'to for', talk: 'to', speak: 'to',
    depend: 'on', rely: 'on', insist: 'on', concentrate: 'on', focus: 'on', count: 'on', comment: 'on',
    consist: 'of', approve: 'of', dream: 'of', think: 'of', hear: 'of', remind: 'of',
    believe: 'in', succeed: 'in', specialise: 'in', specialize: 'in', participate: 'in', invest: 'in',
    laugh: 'at', stare: 'at', smile: 'at', point: 'at', shout: 'at',
  }).map(([v, p]) => [v, p.split(' ')])
);

// Verbs commonly followed by a to-infinitive or an -ing form that completes them.
export const TAKES_INFINITIVE = new Set(
  `want need decide try hope plan like love hate prefer begin start continue agree promise refuse learn seem appear
  ask tell expect manage fail offer choose forget remember pretend afford tend wish would intend mean arrange
  attempt threaten deserve dare claim help encourage allow force invite order persuade remind teach warn advise
  get wait prepare struggle hesitate happen used ought have going able supposed`.split(/\s+/)
);
export const TAKES_GERUND = new Set(
  `enjoy finish stop mind avoid keep consider suggest like love hate start begin practice practise miss imagine
  quit deny admit risk recommend delay postpone mention appreciate dislike can't resist give spend waste continue
  remember forget try regret involve go`.split(/\s+/)
);

export const PERSONAL_PRONOUNS = new Set(['i', 'you', 'he', 'she', 'it', 'we', 'they', 'me', 'him', 'her', 'us', 'them', 'myself', 'yourself', 'himself', 'herself', 'itself', 'ourselves', 'yourselves', 'themselves', 'someone', 'somebody', 'anyone', 'anybody', 'everyone', 'everybody', 'no one', 'nobody', 'one']);

// Adjectives and the preposition that completes them: afraid [of dogs], used [to the
// noise], good [at maths]. The phrase after them completes the adjective rather than
// saying where or when.
export const ADJ_PREPS = new Map(Object.entries({
  used: ['to'], accustomed: ['to'], afraid: ['of'], scared: ['of'], frightened: ['of'], terrified: ['of'],
  proud: ['of'], fond: ['of'], aware: ['of'], tired: ['of'], sick: ['of'], full: ['of'], capable: ['of'],
  jealous: ['of'], ashamed: ['of'], sure: ['of', 'about'], certain: ['of', 'about'], typical: ['of'],
  good: ['at', 'for'], bad: ['at', 'for'], better: ['at'], worse: ['at'], brilliant: ['at'], terrible: ['at'],
  interested: ['in'], involved: ['in'], keen: ['on'], dependent: ['on'], based: ['on'],
  similar: ['to'], married: ['to'], kind: ['to'], polite: ['to'], rude: ['to'], related: ['to'], close: ['to'], equal: ['to'],
  different: ['from', 'to'], free: ['from', 'of'], absent: ['from'],
  responsible: ['for'], famous: ['for'], ready: ['for'], late: ['for'], sorry: ['for', 'about'], grateful: ['for'], suitable: ['for'],
  worried: ['about'], excited: ['about'], nervous: ['about'], happy: ['about', 'with'], angry: ['about', 'with'], upset: ['about'], curious: ['about'], serious: ['about'],
  pleased: ['with'], satisfied: ['with'], familiar: ['with'], bored: ['with'], busy: ['with'], disappointed: ['with', 'in'], annoyed: ['with'],
  surprised: ['at', 'by'], shocked: ['at', 'by'], amazed: ['at', 'by'],
}));
