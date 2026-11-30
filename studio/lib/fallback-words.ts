/**
 * About 1,000 common English words, lowercase, most common first.
 * Used when the AI is unavailable and by the word sprint game.
 * Duplicates are removed when the list is built.
 */
const RAW = `
the be to of and a in that have i it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us is are was were been has had did said went made got
am very much more many must should may might shall each every both few little long own same such too here where why while again against before below between during under until above off down through before once never always often sometimes already still yet ever
yes no please thanks thank sorry hello hi hey bye goodbye okay ok help need want love like hate feel feeling pain hurt sick tired sleep rest awake hungry thirsty hot cold warm cool water food eat drink coffee tea milk juice bread soup fruit apple banana orange rice meat chicken fish egg eggs cheese sugar salt cake pie
mom dad mother father son daughter brother sister wife husband baby child children kid kids family friend friends nurse doctor caregiver helper man woman boy girl men women person someone anyone everyone nobody everybody
home house room bed bath bathroom kitchen door window chair table floor wall light lights lamp fan heat air blanket pillow pillows sheet shower toilet sink soap towel
tv television radio phone call text message email computer laptop screen keyboard mouse tablet music song songs movie movies show game games book books paper pen letter news picture photo video
go going gone come coming came leave left stay stop start begin end finish open close turn move walk run sit stand lie wait hold bring carry put set keep let try tell ask answer talk speak say read write listen watch hear look see show find lose
today tomorrow yesterday tonight morning afternoon evening night noon week weekend month year hour minute second monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december
one two three four five six seven eight nine ten eleven twelve twenty thirty forty fifty hundred thousand zero first second third last next
red blue green yellow black white brown gray grey pink purple big small large tall short high low long wide narrow thin thick heavy light fast slow quick quickly slowly soft hard loud quiet bright dark clean dirty dry wet full empty old young new
happy sad angry afraid scared worried nervous calm upset glad proud lonely bored excited comfortable uncomfortable better worse best worst fine great nice bad good ready sure safe right wrong true false real easy difficult hard possible
head face eye eyes ear ears nose mouth teeth tooth tongue neck throat shoulder shoulders arm arms elbow hand hands finger fingers chest back stomach hip hips leg legs knee knees foot feet toe toes skin bone bones heart lung lungs body
medicine medication pill pills tablet shot oxygen mask tube breathe breathing cough sneeze itch itchy swollen bleeding dizzy nausea fever headache cramp cramps sore ache numb weak strong tight loose position adjust adjusted roll rolled lift lifted raise lower suction
hospital clinic office store shop market bank church school work job car truck bus train plane taxi ride drive driving street road city town park garden yard outside inside upstairs downstairs near far away
yes sure maybe perhaps certainly really actually probably definitely exactly simply especially nearly almost enough quite rather
and or but because if though although unless whether either neither nor so than as like with without within about around across along among behind beside beyond except inside outside toward towards upon onto
me my mine myself you your yours yourself him his himself her hers herself it its itself we our ours ourselves they their theirs themselves this that these those who whom whose which what where when why how
is am are was were be been being have has had having do does did doing done can could will would shall should may might must
know knew known think thought believe believed understand understood remember remembered forget forgot forgotten learn learned teach taught decide decided hope hoped wish wished wonder wondered mean meant care cared
give gave given take took taken make made get got getting buy bought sell sold pay paid cost spend spent send sent bring brought build built break broke broken fix fixed cut cook cooked wash washed clean cleaned brush brushed dress dressed
play played sing sang dance danced laugh laughed smile smiled cry cried pray prayed visit visited meet met invite invited share shared join joined follow followed
want wanted need needed like liked love loved miss missed enjoy enjoyed prefer preferred choose chose chosen
use used using work worked working live lived living die died born grow grew grown change changed
bye welcome excuse pardon congratulations birthday christmas holiday vacation weekend party dinner lunch breakfast supper snack meal
thing things something anything everything nothing place places way ways part parts kind kinds sort lot lots bit piece pieces side sides end ends point points case cases fact facts idea ideas reason reasons problem problems question questions answer answers word words name names number numbers line lines story stories
life world country state states area areas group groups company system program government water money business night week month hand eye door party power moment minute second
able about above across act add afraid after again age ago agree ahead air alone along already also always among angry animal another anyone anything appear arrive ask attention
beautiful because become before behind believe belong beside better between beyond bird birds boat both bottom box bright brother busy buy
cat cats dog dogs horse cow pig sheep duck bird birds fish pet pets tree trees flower flowers grass sun moon star stars sky cloud clouds rain snow wind storm weather sea ocean river lake mountain hill field
camera card cards chair check choice circle class clock clothes clothing coat color colors corner count course cover cross crowd cup
dance danger dear deep different dinner direction doll dollar dream dress drop dust
early earth east easy edge empty enjoy enter evening exact example exercise expect explain
fall far farm fat fear field fight fill final fire flag floor fly follow foot forest forget form forward free fresh front fun future
glass gold ground guess guide gun
half hat hello hope hotel however huge human hurry
ice idea important include inside interest island
jacket join joy jump
key king kiss knee knife
lady land large later laugh lay lead leaf learn leg length lesson letter level lift list listen local lock lonely loud lucky lunch
machine mail main mark matter meal meet middle mind minute mirror modern mouth music
near neck neighbor nobody noise north notice
ocean offer often oil order outside own
pair paint pants parent party pass past pay peace pick plan plant plastic plate pocket polite pool poor pot pour prepare present pretty price prize promise pull push
queen quiet quite
race rain reach ready remember repeat rest return rich ring rock roll roof round rule rush
sad safe sail salad same sand save scene season seat second secret seem sentence serve shape sharp shelf ship shirt shoe shoes shop shout silver simple single sir size skirt smell smoke snow soap sock sofa soldier somebody son soon sort sound south space special speed spell spend spoon sport spring square stairs stamp stick stone storm strange stranger stream strength strike study subject suddenly suit summer support surprise sweet swim
tail talk taste team tell test thank thick thin throw ticket tie tiny tip tire tonight tool top touch tour towel tower toy track trade travel trip trouble trust
uncle understand unit upon useful usual
valley value visit voice
wake wall warm warn wash waste wave wear wedding west whole wife wild wind window winter wise wish wonder wood wool worry worth wrap
yard yellow young youth
zoo
`;

const seen = new Set<string>();
const words: string[] = [];
for (const w of RAW.split(/\s+/)) {
  if (w !== "" && !seen.has(w)) {
    seen.add(w);
    words.push(w);
  }
}

/** Common English words, most common first, no duplicates. */
export const FALLBACK_WORDS: readonly string[] = words;
