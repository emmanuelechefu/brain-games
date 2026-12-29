import {dealer,shuffle} from './shuffle.mjs'

// Everyday words by length. When the same letters spell other real words, those
// follow the main word after a slash. They count as correct answers too.
const lists={
  3: `cat/act/tac add/dad age air ant/tan art/rat/tar ask bag/gab bar/bra bat/tab bed bee big bin/nib bit bow box
    boy/yob bug bun bus/sub buy cab can cap car/arc cow cry cup cut day end/den dig dog/god dot dry ear/are/era
    eat/ate/eta/tea egg elf eye fan far fig fix fly fog fox fun gap gas/sag gem gum/mug hat hen hop hug/ugh ice
    ink/kin jam jar jaw jet joy key kid kit lab/bal leg/gel lid lip log map/amp mix mop/pom mud net/ten new/wen
    nut oak oil old one/eon owl/low own/now/won pan/nap paw pea/ape pen pet pie pig pin/nip pop pot/opt/top red
    rib row rug run/urn sad/ads saw/was sea set sew shy sit/its six sky sun/nus tag tap/apt/pat tie tin/nit toe
    toy tub/but two/tow/wot van vet war/raw way/yaw web wet win zip zoo`,
  4: `able/bale acid army away baby back ball band bank barn/bran bath/baht bean/bane bear/bare/brae bell belt
    bike bird blue/lube boat body bone book boot bowl/blow burn bush/hubs cake calm/clam camp card cave city
    clay/lacy club coat/taco coin/icon cold/clod cook corn crab crib/bric crow cube dark deck desk dice/iced
    door/odor/rood drum duck dust/stud earn/near easy/ayes/yeas echo face farm fast/fats fire/rife fish flag
    foam fold food foot fork frog game/mage/mega gate gift girl glue/luge goat/toga gold golf/flog good
    grid/gird hand harp hawk hero hill hope horn huge idea/aide iron jazz joke jump kick kind/dink king kite
    knee/keen lamp/palm lazy leaf/flea lion/lino/loin lock loud/ludo luck lung maze menu milk mind moon/mono
    myth neck nest/nets/sent/tens nice/cine noon open/nope/peon/pone oven park pink play plum/lump pond pony
    pool/loop/polo quiz rain rich ring/grin road rock/cork roof rope/pore/repo ruby/bury rush sail/ails
    salt/alts/last/lats/slat sand/ands sing/gins/sign sink/inks/kins/skin snow/owns/sown soap sock soda
    sofa/oafs song/snog star/arts/rats/tars/tsar swim tent tiny town/wont tree tuna/aunt twin ugly unit
    vase/aves/save vote/veto walk warm wave wind wing wolf/flow/fowl wood yard/dray yoga zero zone`,
  5: `actor alarm album alien amber/bream apple apron arrow award bacon badge bagel/gable basic beach berry black
    blend block board/broad brain brave bread/bared/beard/debar brick bring broom brown brush/shrub build bunny
    cabin camel candy cargo carol/coral chain/china chair chalk cheek chess chest/techs chick child
    cider/cried/dicer/riced clean/lance climb clock cloud/could clown coach comic couch cover crane/caner/nacre
    crown daisy dance/acned/caned dream/armed dress drink drive/diver/rived eagle early/layer/relay
    heart/earth/hater elbow/below/bowel empty extra/taxer fairy field/filed/flied flame float/aloft flour fluid
    focus frame fresh frost/forts fruit funny ghost/goths giant glass/slags globe glove grape/gaper/pager grass
    green/genre guard guide happy hippo honey horse/shore hotel house human ivory jelly jewel juice juicy koala
    label laser/earls/reals laugh lemon/melon light lucky lunch magic maple/ample match medal/lamed metal model
    money month motor mouse/moues mouth movie music nacho night/thing noise nurse/runes ocean/canoe olive/voile
    onion opera orbit otter paint panda paper party peach/cheap pearl/paler phone photo piano pilot pizza
    plane/panel/penal plant plate/leapt/lepta/petal/pleat point/pinto/piton pouch power pride/pried prize proud
    puppy queen quick quiet/quite radio raven river robin robot rocky/corky royal ruler/lurer salad scarf
    shark/harks sheep shelf/flesh shell/hells shirt skate/stake/steak/takes/teaks skull sleep/peels
    smart/marts/trams smile/limes/miles/slime snack snake/sneak solid/idols/lidos spoon/snoop sport/ports/strop
    squid/quids stamp/tamps steam/mates/meats/tames/teams stone/notes/onset/steno/tones storm story/troys/tyros
    sugar sunny sweet/weest table/bleat tiger toast/stoat tooth torch tower/wrote train/intra treat truck tulip
    uncle video voice wagon water whale/wheal wheat wheel white/withe witch world worry yacht young zebra/braze`,
  6: `acorns action/atonic/cation animal/lamina/manila anchor answer artist/strait/traits autumn
    badger/barged/garbed bakery ballet banana banner basket beaver bottle bounce branch breeze bridge bright
    bronze bubble bucket button cactus camera candle/lanced canyon carpet carrot castle/cleats cheese cherry
    chilly circle/cleric circus clever closet coffee colony comedy cookie copper corner cotton cousin cradle
    crayon custom dancer/craned decade dinner doctor dollar donkey dragon eleven empire energy engine
    escape/peaces fabric family famous farmer/framer father finger/fringe flower/fowler flying
    forest/fortes/foster/softer fossil freeze friend/finder frozen future galaxy garage
    garden/danger/gander/ranged garlic global goblin golden/dongle/longed grocer guitar hammer harbor helmet
    hockey hollow honest hunter iguana island jacket jigsaw jungle kettle kitten ladder/larded lagoon laptop
    lawyer legend lizard locket lovely/volley magnet mammal market meadow melody memory middle mirror mitten
    modern/normed monkey mosaic mother muffin museum napkin nature needle nephew noodle number oxygen
    oyster/storey palace parade parrot/raptor peanut pencil pepper person pickle picnic pigeon pillow pirate
    planet/platen pocket poetry potato powder prince/pincer puddle puppet purple/pulper puzzle rabbit racket
    raisin random recipe/piecer/pierce ribbon rocket saddle/addles safari salmon school season shadow
    silver/livers/sliver singer/reigns/resign/signer sister/resist/resits sketch smooth soccer socket
    spider/prides/prised/spired spring square stormy summer sunset tablet/battle temple/pelmet tennis ticket
    tomato tongue trophy tunnel turkey turtle unique vacuum valley velvet violet violin walnut warmth weapon
    weekly window winner winter/twiner wisdom wizard yellow zipper`,
}
export const wordLists=Object.fromEntries(Object.entries(lists).map(([size,text])=>[size,text.split(/\s+/).map(group=>group.split('/'))]))

const decks=Object.fromEntries(Object.entries(wordLists).map(([size,list])=>[size,dealer(list)]))
export const drawWord=size=>decks[size]()

// Daily training starts no letter in its right place, so no word begins half solved. A word like
// "egg" repeats one letter too often for that, so it gets as close as it can. "words" are the
// main word and any others with the same letters, and the scramble is never one of them.
export function fairScramble(words){
  const letters=[...words[0]],most=Math.max(...letters.map(a=>letters.filter(b=>b===a).length)),fewest=Math.max(0,2*most-letters.length)
  let best=null,placed=Infinity
  for(let i=0;i<400&&placed>fewest;i++){
    const mixed=shuffle([...letters]),same=mixed.filter((l,n)=>l===letters[n]).length
    if(same<placed&&!words.includes(mixed.join(''))){best=mixed.join('');placed=same}
  }
  return best
}
