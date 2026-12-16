"""Proposed new residents, and the Codex design brief for each.

The catalog (HOLLOW-MARCH-PEOPLE) has no one living in several of the
districts this repository has built. Each person here is proposed for one
of those districts, at one of its workplaces, written in the same shape
as a catalog entry (id, name, role, look, region, factionId, story) so it
can be promoted into canon unchanged once it is approved. Each also
carries a brief for Codex, the character designer, written to the people
studio's submission rules.

Writes data/new-characters.json and docs/codex-briefs/<id>.md.
Run: python3 tools/new_characters.py
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent

DISTRICTS = {
    'fen_post': ('Rushlight Fen', 'rushlight-fen', 'The Rushlight Post',
                 'Messages are rolled into rushlights; each word rises in smoke as the wick burns. '
                 'A stilt postal village over reed channels and duckboard causeways.'),
    'chain_divers': ('Anchor Field', 'anchor-field', 'The Chain Divers',
                     'They walk down chains to bring lost cargo up through silt, sailcloth tied round '
                     'the mouth before a dive. A salvage port of chain towers and silt flats.'),
    'penny_mourners': ('Cairnmarket', 'cairnmarket', 'The Penny Mourners',
                       'A penny buys a mourner to the burial fields; a second buys the dead a travelling '
                       'name. A river market town with a mourning guildhall and cairn stalls.'),
    'bitter_guard': ('Salt Watch Gate', 'salt-watch', 'The Bitter Guard',
                     'Travellers open every sack; guards taste a pinch from each load before the winter '
                     'kitchens. A watch gate on a salt road, a tasting hall, a jail kitchen.'),
    'glass_witnesses': ('Mirror-Salt Court', 'mirror-salt', 'The Glass Witnesses',
                        'Polished salt panes ring a disputed site; petitioners swear to a reflection. '
                        'A pane court and a wedding court on a white salt pan.'),
    'black_signal': ('Mirror-Salt Court', 'mirror-salt', 'The Black Signal',
                     'Cyan ribbon brings the touch of a hundred distant hands; fuchsia ribbon carries '
                     "the audience's commands back. A pane theatre behind the Witnesses' cracked pane."),
    'charnel_night': ('The Innermost Village', 'innermost-village', 'The Princes of the Living Dark',
                      'The princes shelter whole villages under the folds of their wings, where bodies '
                      'daylight would unmake live ordinary lives. Body-architecture under a rib canopy.'),
    'order_of_the_last_bed': ('Last Bed', 'last-bed', 'The Saints of the Last Bed',
                              'A patient leaves a fever in the body of a Saint; every empty bed is carried '
                              'out into the street for the next arrival. Pearl wards and laundry courts.'),
    'brine_caravan': ('Blind Serai', 'blind-serai', 'The Blind Caravan',
                      'Glare takes the eyes of the salt guides; a string of hollow gourds tells them where the '
                      'ground has changed under the lead animal. A walled serai and wagon yards at the playa edge.'),
}

# id, name, role, workplace piece, look, story, pose at work
PEOPLE = {
    'fen_post': [
        ('wick_sallow', 'Wick Sallow', 'Lamp filler', 'lamp_filling',
         'oilcloth smock black to the elbow, brass funnel on a neck cord, rush pith tucked behind both ears, '
         'hip waders patched with tar',
         'Fills a hundred rushlights before dawn and can tell by the smell which message will burn badly.',
         'bent over the bench, tipping oil from a can into a row of brass cups'),
        ('hessa_reedle', 'Hessa Reedle', 'Word sifter', 'word_sieve',
         'shallow mesh tray strapped across the chest like a drum, ash-grey gloves, oilskin hood with ear flaps, '
         'spectacles smoked dark',
         'Sieves the ash of burnt messages for words that would not burn, and keeps them in a tin she will not open.',
         'shaking a mesh tray level at the sieve frame, head tilted to listen'),
        ('obed_marl', 'Obed Marl', 'Seal inspector', 'seal_table',
         'long leather apron pocked with wax burns, loupe on a chain, bandolier of wax sticks, rush hat lacquered stiff',
         'Has never let a broken seal through, and has never been told what any of them said.',
         'one eye to the loupe, holding a sealed rushlight to the lamp'),
        ('tamsin_withy', 'Tamsin Withy', 'Duckboard mender', 'duckboard_stack',
         'cork knee pads, mallet through a rope belt, sleeves rolled and tied, mud to the thigh, '
         'pockets heavy with iron staples',
         'Knows every rotten board between the sorting house and the far bank by the sound it makes.',
         'kneeling on a board, mallet raised, a staple held in the teeth'),
    ],
    'chain_divers': [
        ('gil_hawser', 'Gil Hawser', 'Storm netter', 'storm_net',
         'oilskin coat to the shins, net needle and twine spool on a lanyard, salt-stiff beard bound with wire, '
         'one hand wrapped in sailcloth',
         'Mends the nets that catch what the storms throw back, and keeps one torn net that he will not mend.',
         'standing at the net frame, needle drawn through a mesh'),
        ('bryn_sounding', 'Bryn Sounding', 'Freight examiner', 'freight_table',
         'rubber gloves to the elbow, crowbar through a belt loop, ledger in a tin case, silt dried grey to the knees, '
         'ring of brass tags at the hip',
         'Opens what the divers bring up through the silt and writes down who it belonged to, if anyone still answers to it.',
         'prising a crate lid with the crowbar, ledger open on the table'),
        ('idris_vane', 'Idris Vane', 'Weather scholar', 'weather_mast',
         'layered coats under a wax cape, brass barometer on a strap, notebooks bound in twine, '
         'cloth cap with a weathervane pin, ink-stained fingers',
         'Reads the wind for the divers; has been right about every storm and wrong about every calm.',
         'face turned up to the mast, writing without looking at the page'),
        ('mags_tarrow', 'Mags Tarrow', 'Night ferrier', 'night_skiff',
         'dark wool jersey under a hooded oilskin, ferry lantern on a pole, oar slung across the back, '
         'necklace of cork floats',
         'Rows the divers out to the chains after dark and never asks what they came up with.',
         'leaning on the skiff, lantern pole planted, waiting'),
    ],
    'penny_mourners': [
        ('mattie_cane', 'Mattie Cane', 'Seat caner', 'caning_bench',
         'black apron with cane splints in its pocket, short knife at the wrist, mourning band on the sleeve, '
         'hair pinned under a black kerchief',
         'Recanes the six stools after every procession; the seats wear through where people grip them.',
         'seated low, weaving cane across a stool frame on the knees'),
        ('pell_ashby', 'Pell Ashby', 'Tea bearer', 'tea_cart',
         'black coat with brass buttons gone green, urn strap across the chest, cups hooked on the belt, '
         'cloth over one arm',
         'Pours for the mourners at the burial fields, and always pours one more cup than there are mourners.',
         'pouring from the urn, one cup held out to no one'),
        ('ivo_hollin', 'Ivo Hollin', 'Echo tutor', 'echo_horn',
         'tall and stooped, long grey scarf, brass ear trumpet, coat lining pinned with folded notes',
         "Teaches hired mourners to weep in the voice of the dead's own family, and keeps the voices in a ledger by street.",
         'ear trumpet raised to the horn, other hand conducting a student'),
        ('sabel_thorne', 'Sabel Thorne', 'Veil cutter', 'veil_table',
         'black lace sleeves, shears on a ribbon, pins along the collar, a half veil of her own, linen dust on the skirt',
         'Cuts every veil to the measure of the face it hides, and has cut her own four times.',
         'shears open over black linen, measuring by eye'),
    ],
    'bitter_guard': [
        ('calder_brack', 'Calder Brack', 'Road magistrate', 'magistrate_bench',
         'grey greatcoat crusted white at the hem, flat-brimmed hat stained with salt, chain of office hung with '
         'brass tasting spoons, white stubble, cracked lips',
         "Refused the governor's salt and still sits the bench; every load on the road passes his tongue before the kitchens.",
         'seated at the bench, a spoon to the lips, eyes on the traveller'),
        ('ruth_saltash', 'Ruth Saltash', 'Brine cook', 'brine_pan',
         'salt-crusted leather apron, forearms scarred by burns, long iron rake, kerchief over nose and mouth',
         'Boils the confiscated brine down for the winter kitchens and can name the well each crust came from.',
         'raking crust across the pan, leaning back from the steam'),
        ('ned_kittering', 'Ned Kittering', 'Mess steward', 'mess_stove',
         'white canvas tunic gone grey with soot, ladle on a chain, ring of store-room keys, padded sleeves',
         "Trusts no sack the guards have not tasted, and no guard who has not eaten his stew.",
         'stirring a pot, keys in the other fist'),
        ('ysmay_furrow', 'Ysmay Furrow', 'Caravan checker', 'caravan_check',
         'grey watch coat, tasting spoon on a cord, sack knife, bundle of tally sticks, glare goggles, '
         'scarf white with salt',
         'Opens every sack on the salt road and has never tasted the same pinch twice.',
         'slitting a sack at the rail, spoon ready'),
    ],
    'glass_witnesses': [
        ('orla_facet', 'Orla Facet', 'Court stenographer', 'shorthand_desk',
         'pale salt-linen robe, ink-black fingertips, shorthand slate on a cord, thin glare veil over the eyes',
         'Takes down what petitioners swear to their reflections, and what the reflections seem to swear back.',
         'writing fast on the slate, face turned to a pane'),
        ('teo_burnish', 'Teo Burnish', 'Silversmith', 'silversmith_bench',
         'leather apron dusted with silver, magnifier visor, roll of burnishing tools, forearms flecked with small burns',
         'Silvers the backs of the court panes, and will not work on a pane that has already seen a lie.',
         'burnishing a small mirror under the visor'),
        ('mina_vow', 'Mina Vow', 'Keeper of wedding mirrors', 'mirror_cabinet',
         'white gloves, ring of tiny brass keys, salt-white shawl, veiled hat',
         'Holds each wedding mirror in trust until one of the pair breaks the vow it reflected.',
         'opening a cabinet door with one gloved hand, the other on her keys'),
    ],
    'black_signal': [
        ('ashe_volley', 'Ashe Volley', 'Conductor', 'conductor_podium',
         'long black coat with cyan and fuchsia ribbon cuffs, baton of twisted black wire, horn earpiece, gaunt face',
         'Conducts the hundred distant hands; has never seen one of them, and claims to know each by its touch.',
         'arms raised on the podium, baton mid-stroke'),
        ('sorrel_keen', 'Sorrel Keen', 'Cage singer', 'singing_cage',
         'ragged stage dress, throat wrapped in cyan ribbon, bare feet blacked with ash, hair cropped',
         'Sings inside the cage so the audience can command the song but never touch the singer.',
         'standing in the cage, hands on the bars, mid-song'),
        ('hob_tether', 'Hob Tether', 'Borrowed-hand rigger', 'hand_rig',
         'harness of cables over a work shirt, gloves stitched with fuchsia thread, spare cloth hands hung at the belt, '
         'welding goggles pushed up',
         'Fits the borrowed hands to the rig, and keeps the ones that came back wrong in a box under the stage.',
         'fitting a cloth hand onto the rig arm'),
        ('ines_marrow', 'Ines Marrow', 'Keeper of signatures', 'signature_ledger',
         'high black collar, fine chain from the left wrist to the ledger, pen pushed through the hair, '
         'ink at the corners of the mouth',
         'Keeps the ledger of everyone who signed for a seat, and the twenty signatures the Pit was offered.',
         'turning a page of the chained ledger, pen poised'),
    ],
    'charnel_night': [
        ('ammon_lath', 'Ammon Lath', 'Nursery mason', 'nursery_wall',
         'grey work smock stiff with lime, trowel worn crescent-thin, knee guards of folded hide, eyes adjusted to the dark',
         'Builds the walls children grow up behind in the wing-fold, thick enough that no daylight has ever found them.',
         'pressing mortar into a course of soft stone'),
        ('veda_spareling', 'Veda Spareling', 'Keeper of spare limbs', 'limb_rack',
         'long oilcloth coat, wax-cloth bundles slung across the back, labelled tags on twine, gloves of fine kid',
         'Keeps the spare limbs that daylight-damaged bodies borrow, and writes down whose each one was.',
         'hanging a wrapped bundle on the rack, reading its tag'),
        ('crane_osier', 'Crane Osier', 'Reed-paper presser', 'reed_press',
         'sleeveless felt jerkin, forearms stained green-brown with pulp, reed knife at the hip, shallow mould frame in hand',
         'Makes the reed paper the treaties are copied onto, soft enough to fold into the dark and not crack.',
         'leaning on the press bar, pulp dripping'),
        ('lune_marrowby', 'Lune Marrowby', 'Treaty copyist', 'copy_desk',
         'heavy dark robe, candle hood shading the face, fingers bound in ink-dark cloth, writing slope worn to a hollow',
         'Copies the treaties the princes make with the daylight world, and keeps one clause back from every copy.',
         'bent over the copy desk, writing by touch'),
    ],
    'order_of_the_last_bed': [
        ('bertil_copper', 'Bertil Copper', 'Launderer', 'laundry_copper',
         'sleeves rolled past the elbow, arms boiled pink, long wooden dolly stick, sackcloth apron, steam-curled hair',
         'Boils the fever out of the sheets after a Saint has taken it, and swears the water runs warm for a day after.',
         'working the dolly stick in the copper, leaning into the steam'),
        ('greta_lisle', 'Greta Lisle', 'Shroud washer', 'shroud_line',
         'pearl-grey habit, pegs clipped along the hem, basket on the hip, lips moving in a count',
         'Washes the shrouds the Saints sleep in, and counts the pegs aloud so the line never holds one too many.',
         'pegging a long shroud to the line'),
        ('osk_vial', 'Osk Vial', 'Bottle keeper', 'bottle_rack',
         'apothecary coat with a hundred small pockets, corks in a bag, pearl-glass monocle, sharp-cornered labels',
         'Keeps the bottles of what each patient left behind, and will not say whether the bottles stay sealed.',
         'holding a bottle up to the light, label pinched between two fingers'),
    ],
}

PEOPLE['brine_caravan'] = [
    ('garth_mora', 'Garth Mora', 'Master of the noon train', 'caravan_serai',
     'sun-cracked leather coat to the ankle, a string of small gourds across the chest like a bandolier, '
     'eyes milky from glare and wrapped in a grey band, a long iron-shod staff',
     'Leads the noon train across the salt by the sound of the gourds; the silent wagon in his yard still draws '
     'its driver\'s wages every week.',
     'standing in the serai gate, head tilted to the gourds, staff planted'),
    ('orin_halloway', 'Orin Halloway', 'Compass singer', 'compass_stone',
     'layered pale robes against the glare, smoked lenses pushed up on the brow, brass tuning fork on a cord, '
     'throat scarf worn thin',
     'Sings the compass at the stone each dawn so the blind guides can walk the bearing by ear.',
     'one hand on the brass dish, mouth open on a held note'),
    ('pella_drumm', 'Pella Drumm', 'Road drummer', 'road_drum',
     'sleeveless jerkin over bound ribs, two padded beaters through the belt, ears stopped with wax, '
     'forearms like rope',
     'Drums the road ahead of the train; a skipped beat means the ground under the lead mule has changed.',
     'beaters raised over the road drum'),
    ('kes_marrock', 'Kes Marrock', 'Muleteer', 'mule_rail',
     'dust-grey smock, nosebags and halters over one shoulder, gourd charm braided into the hair, '
     'boots wrapped in sacking',
     'Knows each mule by the sound of its gourd and has never once looked at one directly in the noon glare.',
     'tightening a halter at the rail, listening'),
    ('tobin_ashgrove', 'Tobin Ashgrove', 'Salt packer', 'salt_packing',
     'canvas apron stiff with salt, cracked hands bound in cloth, packing needle and twine, '
     'cap pulled low against the glare',
     'Packs the salt so it sounds right when the mule walks; a pack that rings wrong is opened and packed again.',
     'stitching a salt pack shut, ear close to the bundle'),
    ('wren_scaldy', 'Wren Scaldy', 'Lens smoker', 'lens_shed',
     'soot-black apron, tongs at the hip, a row of smoked lenses on a wire across the chest, '
     'one eye bandaged from a cracked lens',
     'Smokes the lenses the guides wear for the noon legs, darker each year as the glare gets worse.',
     'holding a lens in tongs over the shed mouth'),
]

DISTRICTS['lucent_synod'] = ('Pale Measure', 'pale-measure', 'The Synod of the First Light',
                             'The Synod keeps a sliver of dawn behind smoked glass, and pilgrims still bring barley to '
                             'see whether the seed will take. White stone terraces, black glass, incomplete brass halos.')
DISTRICTS['pale_assize'] = ('Pale Measure', 'pale-measure', 'The Assize of Weights',
                            "A brass balance takes testimony in one pan and the speaker's seal in the other. A white "
                            'weigh house with a columned porch, evidence boxes and standard ounces.')

PEOPLE['lucent_synod'] = [
    ('seraphel_orr', 'Seraphel Orr', 'Arch-Lumen, steward of the captive dawn', 'offering_table',
     'tall and stooped, white-gold cassock gone grey at the hem, an incomplete brass halo worn on a collar frame, '
     'smoked spectacles, barley dust on both sleeves',
     'Inspects every sheaf the pilgrims bring, and has quietly stopped the sowing so no one learns the seed no longer takes.',
     'turning a barley head over in both hands above the inspection table'),
    ('dorcas_lume', 'Dorcas Lume', 'Erasure clerk', 'erasure_lectern',
     'white linen sleeves tied back, a brass scraping knife on a chain, cheeks pale from lamp work, '
     'black ink worn into the fingertips',
     'Scrapes names out of the register when the liturgy burns a memory, and keeps the shavings in an envelope.',
     'bent over the lectern, scraping a line from the black book'),
    ('absalom_grey', 'Absalom Grey', 'Keeper of the consent registry', 'consent_registry',
     'long grey coat with a hundred small brass tags pinned down the front, ring of drawer keys at the belt, '
     'close-cropped white hair',
     'Holds the consent of every pilgrim who let the light take something, and knows which drawers are empty.',
     'drawing out a registry drawer, reading a slip held up to the light'),
    ('pip_halloran', 'Pip Halloran', 'Finch tuner', 'finch_aviary',
     'small and quick, brass tuning fork behind one ear, waistcoat with seed in every pocket, '
     'feather-down on the shoulders',
     'Tunes the finches to sing at the exact pitch of dawn, and has one that sings a note no one has heard before.',
     'one hand on the aviary bars, tuning fork raised to the cage'),
]
PEOPLE['pale_assize'] = [
    ('ursella_finch', 'Ursella Finch', 'Presiding justice of the balance', 'justice_seat',
     'heavy black robe with a brass-chain collar of standard ounces, white bands at the throat, '
     'grey hair pinned flat, a seal ring on each thumb',
     'Taught Maud Trefoil the law of the balance, and has never once let a sentence weigh lighter than its seal.',
     'seated high on the dais, one hand resting on the small balance'),
    ('tobias_crumb', 'Tobias Crumb', 'Crumb bailiff and bread judge', 'bread_bench',
     'floured apron over a bailiff\'s coat, brass crumb tongs on a cord, round spectacles, a ledger under one arm',
     'Weighs every loaf brought before the court to the crumb, and fines the baker for each crumb short.',
     'leaning over the bench, lifting a loaf onto the little balance'),
    ('nell_assay', 'Nell Assay', 'Ounce maker', 'ounce_forge',
     'leather apron scorched brown, sleeves rolled, brass filings in her eyebrows, a hammer and calipers at the belt',
     'Casts the standard ounces the whole Assize is weighed against, and files each one until the balance agrees.',
     'filing a brass ounce at the rack beside the forge'),
    ('quill_hartwright', 'Quill Hartwright', 'Evidence keeper', 'evidence_rack',
     'narrow black coat, a bundle of tagged box keys, cotton gloves, a pencil behind each ear',
     'Keeps the evidence boxes, and knows which one holds the stolen seal that was balanced to the grain.',
     'reaching up to slide an evidence box from the rack'),
    ('bram_tapster', 'Bram Tapster', 'Pint justice', 'pint_measure',
     'barrel-chested, stained leather jerkin, a row of brass pint measures hung across the chest on a strap',
     'Settles disputes over short pints by measuring them before the parties, then drinks the evidence.',
     'pouring from the barrel tap into a brass pint measure'),
    ('edda_yarrow', 'Edda Yarrow', 'Royal-yard examiner', 'yard_standard',
     'pale wool coat, knotted measuring cord wound round one arm, iron rule slung on the back like a staff',
     'Checks every merchant yard against the royal standard, and marks the cheats with a notch on their rods.',
     'laying a merchant\'s rod along the iron standard'),
]

DISTRICTS['lock_brethren'] = ('Sluice Chapel', 'sluice-chapel', 'The Lock Brethren',
                              'The Brethren open the chapel sluices by singing down iron pipes; each gate takes a '
                              'different note. A wet stone chapel over a lock flight, iron pipes through its roof.')

PEOPLE['lock_brethren'] = [
    ('anka_mire', 'Anka Mire', 'Voice of the lowest gate', 'precentor_stand',
     'broad and weathered, a choir smock gone green at the hem over oilskin, a brass speaking cone on a strap, '
     'throat wrapped in wool against the damp',
     'Sings the lowest gate open each dawn, and is the only one who knows the drowned boy\'s name that would close it forever.',
     'leaning into the speaking cone at the head of the pipe, mouth open on a held note'),
    ('osric_tallow', 'Osric Tallow', 'Hinge oiler', 'hinge_oiling',
     'leather apron black with grease, oil can on a hook at the hip, sleeves cut off at the elbow, '
     'cap with a rag tucked under it',
     'Oils every hinge on the flight by ear, and can hear a dry one from three gates away.',
     'tipping an oil can into the gate hinge, head cocked to listen'),
    ('lissa_brine', 'Lissa Brine', 'Water-clock minder', 'water_clock',
     'long grey coat buttoned to the throat, chalk and slate on a cord, a brass float key on her belt',
     'Reads the water clock every quarter hour and chalks the level on the chapel door, wet or dry.',
     'chalking a mark on a slate, eyes on the rising level'),
    ('dunstan_keel', 'Dunstan Keel', 'Lamp diver', 'lamp_diving',
     'canvas diving suit rolled to the waist, brass helmet under one arm, lead boots, a sealed lamp on a hose',
     'Goes down with a sealed lamp to light the lower gates, and once came up with a hymn book no one had lost.',
     'seated on the rig, lacing a lead boot, helmet beside him'),
    ('mabyn_reed', 'Mabyn Reed', 'Underwater reader', 'reading_tank',
     'close-cropped hair, a waxed reading cape, a glass-fronted box on a strap, fingers pale and wrinkled from the water',
     'Reads letters drowned in the lock aloud to the choir, and keeps the ones addressed to no one.',
     'bent over the tank, lifting a wet page into the lamplight'),
]

DISTRICTS['noon_exiles'] = ('White Meridian', 'white-meridian', 'The Exiles of Noon',
                            'At the meridian a shadow must stand beneath its owner at noon; those whose shadows stray '
                            'live beyond the last dial. A dial field, an hour house, a shallow camp of shade awnings.')

PEOPLE['noon_exiles'] = [
    ('lida_parry', 'Lida Parry', 'Speaker beneath the dial', 'toll_stripe',
     'small and sun-darkened, a bleached canvas hood, bare feet wrapped in strips of linen, '
     'a brass dial disc worn as a brooch, her shadow drawn on the ground around her in chalk',
     'The free shadows chose her by sheltering her feet, and she keeps the toll stripe that marks where the meridian ends.',
     'standing at the striped bar, one hand raised to stop a traveller'),
    ('corvin_stray', 'Corvin Stray', 'Shortest-road guide', 'guide_post',
     'long and thin, a wide straw hat, a staff notched with distances, dust to the knees, shadowless at noon',
     'Knows a shorter road to everywhere, and will not say why every one of them passes the last dial.',
     'leaning on the guide post, pointing the staff down one arm of the sign'),
    ('hester_lime', 'Hester Lime', 'Sign painter', 'sign_easel',
     'paint-stiff smock, brushes in a roll on her hip, a scarf over the mouth against dust, white paint to the elbows',
     'Paints the signs that tell travellers where noon is, and moves the lettering a hand west every year.',
     'brush raised to the easel, lettering a sign'),
    ('ambrose_tick', 'Ambrose Tick', 'Hour-mark walker', 'hour_marker',
     'tall and slow, a lantern on a pole, a ledger of hours strapped to the chest, worn sandals, '
     'a sun-cracked leather cap',
     'Walks the hour marks all day so the hours stay where they were set, and sleeps at noon in his own shadow.',
     'lifting the lantern to read a notch on the hour stone'),
    ('wynn_forge', 'Wynn Forge', 'Counterfeit watchmaker', 'watch_bench',
     'jeweller\'s loupe on a band, fingerless gloves, a waistcoat sewn with a dozen watch pockets, '
     'one watch on each wrist showing different hours',
     'Makes watches that keep a noon that comes later, for those whose shadows need time to catch up.',
     'bent over the bench, loupe down, setting a tiny gear'),
]

DISTRICTS['tide_mothers'] = ('Ebb Strand', 'ebb-strand', 'The Tide Mothers',
                             'The Mothers know a sailor by the knot of the cord they tied at birth, and keep a second '
                             'knot for anyone the sea sends back. Shingle steps, a sail loft, a cord archive.')

PEOPLE['tide_mothers'] = [
    ('liria_whelp', 'Liria Whelp', 'Keeper of the birth cords', 'cord_table',
     'heavy and grey-plaited, a salt-stiff shawl over a midwife\'s apron, hundreds of short cords knotted '
     'through the shawl fringe, a bone fid at the belt',
     'Has tied every birth cord on the strand for forty years, and keeps a second knot ready for each of them.',
     'seated at the table, running a cord through her fingers to read its knot'),
    ('ottilie_rune', 'Ottilie Rune', 'Midwife', 'lying_in_bed',
     'sleeves pinned high, a canvas bag of clean linen across the body, scrubbed red forearms, hair under a knotted cloth',
     'Ties the first knot at every birth, and is called to the shingle whenever the sea sends a body back.',
     'leaning over the lying-in bed, linen folded over one arm'),
    ('kester_frond', 'Kester Frond', 'Kelp disentangler', 'kelp_frame',
     'oilskin trousers green to the hip, a bone comb in each hand, kelp shreds caught in the beard',
     'Combs the drowned out of the kelp, and once found a cord in it with a knot nobody on the strand had tied.',
     'combing a long strand of kelp down the frame'),
    ('perpetua_mallow', 'Perpetua Mallow', 'Breath nurse', 'breath_cot',
     'quiet and narrow, a grey nursing apron, a small brass bellows on a cord round the neck, '
     'a sand-glass in the apron pocket',
     'Nurses the half-drowned back to breathing, counting each breath out loud until they count with her.',
     'kneeling at the cot, working the bellows slowly'),
    ('ansel_trunnel', 'Ansel Trunnel', 'Bunk carpenter', 'bunk_bench',
     'leather apron full of trenails, a plane hanging from the belt, sawdust on the shoulders, '
     'a returned sailor\'s knot tied to one wrist',
     'Builds the bunks the returned sleep in, and carves each sailor\'s knot into the headboard.',
     'planing a bunk board on the bench'),
    ('morwenna_call', 'Morwenna Call', 'Harbour piper', 'harbour_pipe',
     'storm coat buttoned high, a brass boatswain\'s pipe on a chain, wind-reddened face, sea boots',
     'Pipes the boats home through fog, and pipes a different call for the ones carrying a body.',
     'pipe to her lips beside the harbour horn, facing the water'),
]

DISTRICTS['mile_widows'] = ('Ninth Mile Inn', 'ninth-mile', 'The Widows of the Ninth Mile',
                            'Each inn along the Graven Road keeps a table for travellers who disappeared between '
                            'milestones, and the Widows serve it before the paying guests. A milestone inn and a halfway dormitory.')

PEOPLE['mile_widows'] = [
    ('dolly_warmwell', 'Dolly Warmwell', 'Mistress of the empty table', 'table_setting',
     'round and upright, black bombazine dress under a starched white apron, a ring of brass keys at the waist, '
     'a mourning brooch of plaited hair, sleeves pushed up',
     'Lays the empty table first every night, and keeps the eraser the Survey gave her in her apron pocket, unused.',
     'setting a plate at an empty chair, hand on its back'),
    ('agnes_halfway', 'Agnes Halfway', 'Dormitory keeper', 'dormitory_beds',
     'thin and tireless, grey shawl crossed over the chest, a bundle of folded sheets on one hip, felt slippers',
     'Keeps one bed in the dormitory made and turned down for a guest who was due nine years ago.',
     'shaking out a sheet over a cot'),
    ('tobin_nailer', 'Tobin Nailer', 'Farrier', 'farrier_forge',
     'big-shouldered, split leather apron, a horseshoe on a thong round the neck, forearms scarred white',
     'Shoes the horses that come in riderless, and nails their shoes on backwards so they walk home.',
     'hammering a glowing shoe on the anvil'),
    ('hettie_selvage', 'Hettie Selvage', 'Blanket binder', 'blanket_frame',
     'quick hands, a pincushion strapped to the wrist, black thread wound round the fingers, a widow\'s cap',
     'Binds every inn blanket with a black edge, and stitches the guest\'s name inside if they never come down to breakfast.',
     'stitching the edge of a blanket stretched on the frame'),
    ('silas_bolt', 'Silas Bolt', 'Night-key keeper', 'key_board',
     'stooped, a lantern in one hand, a long coat with a hundred small pockets, spectacles on a ribbon',
     'Hands out the night keys and counts them back at dawn, and there is always one more key than there are rooms.',
     'lifting a key from its hook, lantern raised'),
]

DISTRICTS['grave_tithe'] = ('Unclaimed Fields', 'unclaimed-fields', 'The Grave Tithe',
                            'A company cart carries two things from a battlefield, the unclaimed dead and a box of '
                            'letters the dead never sent. Cart sheds, a stone letter archive, biers under sheets.')

PEOPLE['grave_tithe'] = [
    ('sera_dusk', 'Sera Dusk', 'Marshal of the letter cart', 'letter_cart',
     'tall and spare, a long grey campaign coat with the badges cut off, a black letter box chained to her belt, '
     'gloves of worn kid, hair cropped under a field cap',
     'Brings the cart in from every field, and has never once opened a letter she did not have to.',
     'standing at the cart tail, one hand on the locked letter box'),
    ('ned_wimble', 'Ned Wimble', 'Sheet quartermaster', 'sheet_rack',
     'round shoulders, a quartermaster\'s ledger and pencil, a stack of folded sheets always on one arm, '
     'sleeve garters, boots blacked',
     'Counts the sheets out and back, and notes every one that comes back with a name written on it.',
     'counting sheets off the rack against his ledger'),
    ('maren_lowe', 'Maren Lowe', 'Face washer', 'wash_table',
     'quiet and steady, a white wrap over the hair, rolled sleeves, a basin cloth over the shoulder',
     'Washes each face so it can be recognised, and keeps a little sketch of the ones that never are.',
     'bent over the table, wringing a cloth above the basin'),
    ('obadiah_nail', 'Obadiah Nail', 'Coffin dresser', 'coffin_trestle',
     'black apron, a mouthful of tacks, a roll of black cloth on a strap, a hammer worn smooth',
     'Dresses every coffin in black cloth, and lines the unclaimed ones with the best of it.',
     'tacking black cloth along a coffin lid'),
    ('pim_cassock', 'Pim Cassock', 'Footprint caster', 'cast_tray',
     'young and earnest, plaster-white hands, a satchel of casts, knees muddy from kneeling in the field',
     'Casts the last footprints on the field, so a mother can lay her hand where her son last stood.',
     'kneeling at the tray, pouring plaster into a print'),
    ('ivo_reckon', 'Ivo Reckon', 'Memory assessor', 'memory_desk',
     'thin and grey, half-moon spectacles, ink-stained cuffs, a pen behind each ear, a ring on a cord round the neck',
     'Reads the unsent letters for what the dead owed and were owed, and keeps the Compact\'s ring until it is claimed.',
     'reading a letter by the desk lamp, pen poised over a ledger'),
]

DISTRICTS['cinder_vigil'] = ('Smothered Kiln', 'smothered-kiln', 'The Cinder Vigil',
                             'They sleep in turns on the kiln floor; when the bricks warm, they wake and call for another '
                             'cart of ash. A kiln-floor dormitory under low arches, the kiln they keep cold beside it.')
DISTRICTS['ninth_hour'] = ('Smothered Kiln', 'smothered-kiln', 'The Ninth Hour',
                           'Twenty demons kneel beneath inverted iron halos; at the ninth stroke they sing a black mass '
                           "in patients' voices. An inverted chapel in the pit below the kiln.")

PEOPLE['cinder_vigil'] = [
    ('luthra_sift', 'Luthra Sift', 'Bride of the night watch', 'blanket_rack',
     'ash-grey wedding veil worn as a hood, a quilted sleeping coat, a needle and black thread at the collar, '
     'bare feet calloused from warm brick',
     'Keeps the blankets and wakes the sleepers, and has been stitching the same vow into her veil every night since the Compact sent the ring.',
     'folding a blanket off the rack, veil drawn back'),
    ('corm_ashby', 'Corm Ashby', 'Grave shepherd', 'kiln_bed',
     'heavy and slow, a crook of fired clay, a fleece over the shoulders gone grey with ash, eyes red-rimmed',
     'Walks the kiln beds counting sleepers the way a shepherd counts sheep, and knows which ones will not wake.',
     'leaning on the clay crook beside a kiln bed'),
    ('nettie_slake', 'Nettie Slake', 'Clay-bath attendant', 'clay_bath',
     'sleeves rolled, forearms grey with slip, a wooden paddle, a cloth tied over hair and mouth',
     'Mixes the cold clay the burnt are laid in, and sings the Vigil\'s count under her breath while it sets.',
     'stirring the bath with the paddle'),
    ('harl_kettle', 'Harl Kettle', 'Wall listener', 'tally_board',
     'thin, one ear pressed flat from years at the brick, a chalk stub, a long coat stiff with ash',
     'Listens at the crack for the Pit\'s vows and chalks each one on the tally board, whether he wants to or not.',
     'ear to the wall, chalk raised to the board'),
]
PEOPLE['ninth_hour'] = [
    ('vathriel', 'Vathriel', 'Celebrant of the inverted mass', 'ninth_bell',
     'tall and gaunt, a cassock worn back to front, an inverted iron halo hung below the chin, '
     'grey skin cracked like fired clay, long fingers',
     'Rings the ninth stroke, and sings the mass in the voice of whichever patient the Saints failed last.',
     'hand on the bell rope, head bowed beneath the halo'),
    ('osmund_quill', 'Osmund Quill', 'Signature clerk of the Pit', 'breath_ledger',
     'hunched, an ink-black tongue, a quill grown from one finger, a ledger chained to the waist, horn stubs filed flat',
     'Collects the signatures the Pit is owed, and keeps the twenty the Black Signal offered in a page of their own.',
     'writing in the ledger with the finger quill'),
    ('ysolde_vent', 'Ysolde Vent', 'Breath collector', 'pit_vent',
     'veiled in soot, glass jars hung from a yoke, cracked iron halo worn upside down, bare clawed feet',
     'Catches the breaths that rise from the vents in jars and seals each one with a patient\'s name.',
     'holding a jar over the vent, lid in the other hand'),
    ('brother_cant', 'Brother Cant', 'Reader of appeals', 'signal_mast',
     'wiry, a wedding sash over a hospice gown, a bundle of appeals tied with cable, eyes milk-white',
     'Reads the appeals that come down the cables aloud to the kneeling twenty, and decides which ones the Pit will hear.',
     'reading from an unrolled appeal at the mast foot'),
]

DISTRICTS['ember_ledger'] = ('Hearthmere', 'hearthmere', 'The Hearthmere Roll',
                            'Every name and every debt of the capital is kept, and loaves are sealed with a handprint. '
                            'A granary-mill core where the queue runs out of the counter door.')
DISTRICTS['bell_wardens'] = ('Hearthmere', 'hearthmere', 'Wardens of the Dusk Bell',
                             'Seven towers pass one note round Hearthmere at dusk. Riggers hold the last rope until '
                             'a watcher sees every lamp come on.')
DISTRICTS['league_of_remaining_hands'] = ('Hearthmere', 'hearthmere', 'The Common League',
                                          'Delegates keep their working gloves on the table so a village can see who '
                                          'spoke for it. An assembly hall with its long table set out in the street.')

PEOPLE['ember_ledger'] = [
    ('odile_measure', 'Odile Measure', 'Scale inspector', 'mill_scale',
     'flour to the elbows, a brass weight on a cord round the neck, a long apron stitched with tally marks, '
     'spectacles pushed up into grey hair',
     'Weighs every sack that comes off the mill and will not sign a short one, even for the Roll.',
     'one hand steadying the beam, watching the pans settle'),
    ('gideon_assay', 'Gideon Assay', 'Pawn and silver tester', 'pawn_table',
     'thin and quick, a jeweller\'s loupe on a ribbon, a waistcoat of many small pockets, ink on the fingertips',
     'Tests the silver that families pledge against flour, and keeps a private list of the pledges never redeemed.',
     'bent over the table, a coin held to the lamp'),
    ('marta_struck', 'Marta Struck', 'Oath-taker', 'oath_stone',
     'broad shoulders, a plain grey shawl, a flour handprint dried on the back of her right hand',
     'Hears the oaths sworn at the stone, and is the one who strikes a name from the Roll when there is no bread for it.',
     'standing beside the stone, palm raised for the next oath'),
]
PEOPLE['bell_wardens'] = [
    ('hesper_lyne', 'Hesper Lyne', 'Rigger', 'ropewalk',
     'lean and weathered, a coil of hemp over one shoulder, rope-burnt palms, a hood tied down against the wind',
     'Lays the bell ropes on the ropewalk and climbs the third tower every dusk to hold the last pull.',
     'walking backwards along the ropewalk, twisting the strands'),
    ('tamsin_wick', 'Tamsin Wick', 'Hemp washer', 'hemp_tub',
     'sleeves rolled to the shoulder, arms red from cold water, a canvas apron, hair bound in a rag',
     'Washes the hemp until it stops smelling of the river, and swears the towers ring truer on her rope.',
     'arms in the tub, wringing a hank of hemp'),
    ('aldo_splice', 'Aldo Splice', 'Splice tester', 'splice_bench',
     'old and careful, a marlinspike in his belt, a hand bell at his hip, a lamp-black smudge across one cheek',
     'Pulls every splice to breaking on the bench before it goes up a tower, and keeps the page cut from the bell book.',
     'seated at the bench, testing a splice between both fists'),
]
PEOPLE['league_of_remaining_hands'] = [
    ('rhoswen_glove', 'Rhoswen Glove', 'Delegate', 'glove_table',
     'a travelling coat patched at the elbows, one working glove worn and its pair laid on the table, a village token on a string',
     'Speaks for three hill villages at the table, and knows the chair has already weighed whether they are worth keeping.',
     'standing at the table, one gloved hand flat beside the other glove'),
    ('piet_allot', 'Piet Allot', 'Oil allotter', 'oil_allotment',
     'stocky, an oil-black leather apron, a dipping measure on a chain, a lantern hook on the belt',
     'Measures out each settlement\'s lamp oil by the League\'s count, and pours a little extra for the ones furthest out.',
     'dipping the measure into a barrel'),
    ('wren_ashcote', 'Wren Ashcote', 'Ash-ledger keeper', 'ash_ledger_desk',
     'ink-grey sleeves, ash rubbed into the lines of both hands, a quill behind the ear, a shuttered lantern at the desk',
     'Writes the League\'s minutes in ash so a vote can be blown away, and has kept a second ledger in ink nobody asked for.',
     'seated at the desk, writing with the lantern half shuttered'),
]


DISTRICTS['root_choir'] = ('Rootshade', 'rootshade', 'The Choir Beneath the Roots',
                          'Beneath Rootshade a garden grows upside down. The harvesters sing into the hanging roots '
                          'to find which fruits have ripened in the dark.')
DISTRICTS['ash_porters'] = ('Ember Gate', 'ember-gate', 'Porters of the Ember Gate',
                           'A porter carries an injured worker through the gate in a basket of cool ash. The fee is '
                           'one story told to the crew on the way.')

PEOPLE['root_choir'] = [
    ('brannoc_graft', 'Brannoc Graft', 'Graft nurse', 'graft_bench',
     'stooped and gentle, a grafting knife on a thong, raffia ties looped over one wrist, soil under every nail',
     'Joins new wood to the hanging stock by touch alone, and talks to each graft as he binds it.',
     'bent over the bench, binding a graft with raffia'),
    ('ysmay_pearwell', 'Ysmay Pearwell', 'Dark-pear grower', 'pear_bed',
     'a broad straw hat she never needs below, a sack apron, eyes pale from years in the dark',
     'Raises pear stock in the beds above before it goes down, and swears the fruit below knows her by her step.',
     'kneeling at the bed, testing a pear with her thumb'),
    ('corrin_blind', 'Corrin Blind', 'Blind fruit buyer', 'fruit_stall',
     'a cloth tied over both eyes by choice, a long coat with deep pockets, a purse of small coins on a cord',
     'Buys the dark fruit sight unseen by its sound in the bowl, and will not buy any fruit that has spoken a name.',
     'holding a fruit to his ear behind the stall'),
    ('hale_winder', 'Hale Winder', 'Lift operator', 'lift_winch',
     'thick-armed, a leather cap, chain grease to the elbows, a brass whistle on a cord',
     'Winds the harvesters down and up again, and counts the songs coming up the shaft to know everyone is still singing.',
     'both hands on the winch handle, listening down the shaft'),
    ('merewen_hush', 'Merewen Hush', 'Choir mistress', 'song_bowls',
     'a long dark shawl, a tuning bowl tucked into her sash, rings of root-stain round her fingers',
     'Teaches the harvesters which note to sing for which fruit, and has stopped teaching the note the roots answer with.',
     'striking a bowl and holding it near her ear'),
]
PEOPLE['ash_porters'] = [
    ('tobiah_carrow', 'Tobiah Carrow', 'Basket weaver', 'weaving_frame',
     'sun-browned and wiry, willow rods tucked behind both ears, a leather thumb guard, grey ash on the knees',
     'Weaves the long carrying baskets, and weaves a story knot into each rim for the first patient it will carry.',
     'at the frame, working a willow rod through the weave'),
    ('dellah_cool', 'Dellah Cool', 'Basket liner', 'lining_bench',
     'a canvas smock grey with ash, a wide scoop at the belt, a cloth over mouth and nose',
     'Lines each basket with ash cooled exactly right, and can tell by the hand whether a bed will soothe or burn.',
     'smoothing ash into a basket with the flat of her hand'),
    ('ivo_gatewright', 'Ivo Gatewright', 'Toll collector', 'toll_booth',
     'a heavy coat with brass toll tokens sewn down the lapels, a ledger slate, a voice worn hoarse',
     'Collects the gate\'s one fee, a story, and writes down only the first line of each so no story is told twice.',
     'leaning from the booth window, slate in hand'),
    ('sorrel_grade', 'Sorrel Grade', 'Ash grader', 'ash_sieve',
     'goggles of smoked glass pushed up, a sieve paddle, forearms dusted to a dull silver',
     'Grades the ash fine, coarse and hot before it reaches the baskets, and keeps the hot grade for the Vigil.',
     'shaking the sieve over the frame'),
    ('ahren_lowe', 'Ahren Lowe', 'Gate midwife', 'midwife_cot',
     'a clean apron over an ash-grey dress, a lantern on a hook at the hip, calm hands',
     'Delivers the children born in the gate passage, and is the one porters send for when a basket comes back speaking.',
     'kneeling by the cot, adjusting the lantern'),
]


RIG = ("Root, Spine, Head, Thigh.-1, Shin.-1, Foot.-1, Thigh.1, Shin.1, Foot.1, "
       "Arm.-1, Forearm.-1, Hand.-1, Arm.1, Forearm.1, Hand.1")


def brief(c, faction_name, region, about):
    return f"""# {c['name']}: Codex design brief

Status: proposed for {faction_name}, not yet canon. Promote it into
HOLLOW-MARCH-PEOPLE `canon.json` only once the brief is approved.

## Who they are

- **Role:** {c['role']}, {faction_name}, {region}
- **Works at:** the `{c['workplace']}` workplace in the faction's quarter
- **Look:** {c['look']}
- **Story:** {c['story']}
- **At work:** {c['pose']}

{faction_name}: {about}

## Prompt for Codex

Design and sculpt {c['name']}, the {c['role'].lower()} of {faction_name} in The Hollow
March. Build from this description: {c['look']}. {c['story']}

1. Paint a concept first: full figure, front, in the March's painted style, a
   rotting industrial-era world (iron, oilcloth, rust, damp timber, lamp smoke).
   Not medieval. No armour, crowns or fantasy trim, and no modern logos or
   lettering. Then paint the rear view.
2. The silhouette must read at 30 m in grey light. Give them one shape that is
   theirs alone, taken from the look above (the tool, the hat or the load they
   carry), and keep it in proportion to a working adult about 1.7 m tall.
3. Build the model on the people studio's actor rig with these joints, named
   exactly, so the walk can pose it: {RIG}. Rest pose: standing, arms
   relaxed at the sides. Hands and the main tool must be separate enough to
   pose.
4. Keep it lean enough for a crowd: textures at 1024 px, one material set. The
   overworld compresses the model with meshopt and WebP on import.
5. Pose evidence: render one combat pose and one at-work pose ({c['pose']}).
6. Deliver to HOLLOW-MARCH-PEOPLE `submissions/{c['id']}/`: `model.glb`,
   `front.webp`, `side.webp`, `rear.webp` and `combat.webp` (square, at least
   480 px, four distinct views), and `review.json` with `decision: "publish"`,
   the concept's `portraitSha256`, and specific `silhouette` and `rear`
   notes. Then run `pose-check.mjs` against HOLLOW-MARCH with the `Head`
   joint and `python3 studio.py submit {c['id']}`, as the studio README says.

## Catalog entry (for canon.json once approved)

```json
{json.dumps({k: c[k] for k in ('id', 'name', 'role', 'look', 'region', 'variant', 'factionId', 'story')}, indent=2)}
```
"""


def main():
    canon_ids = set()
    people_canon = pathlib.Path('/home/claude/hollow-march-people/canon.json')
    if people_canon.exists():
        canon_ids = {c['id'] for c in json.loads(people_canon.read_text())}
    out, docs = [], ROOT / 'docs/codex-briefs'
    docs.mkdir(parents=True, exist_ok=True)
    seen = set()
    for fid, rows in PEOPLE.items():
        region, slug, faction_name, about = DISTRICTS[fid]
        for cid, name, role, workplace, look, story, pose in rows:
            assert cid not in canon_ids and cid not in seen, f'{cid} collides with an existing id'
            seen.add(cid)
            c = {'id': cid, 'name': name, 'role': role, 'look': look, 'region': region,
                 'variant': 0, 'factionId': fid, 'story': story, 'faction': fid,
                 'walkRegion': slug, 'workplace': workplace, 'pose': pose,
                 'status': 'proposed', 'brief': f'docs/codex-briefs/{cid}.md'}
            out.append(c)
            (docs / f'{cid}.md').write_text(brief(c, faction_name, region, about))
    data = {'schemaVersion': 1,
            'about': 'Proposed residents for districts the catalog does not yet people, with a Codex design brief '
                     'each. Not canon until approved and promoted into HOLLOW-MARCH-PEOPLE. Generated by '
                     'tools/new_characters.py.',
            'districts': {fid: {'region': d[0], 'walkRegion': d[1], 'faction': d[2]} for fid, d in DISTRICTS.items()},
            'characters': out}
    (ROOT / 'data/new-characters.json').write_text(json.dumps(data, indent=1) + '\n')
    print(f'{len(out)} proposed residents across {len(PEOPLE)} districts')


if __name__ == '__main__':
    main()
