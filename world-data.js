/* Orientační rozsahy a lokace: Blizzard Forever (nové dungeony) a komunitní
   dungeonový přehled. Legacy seznam odpovídá výchozí sadě 65 výzev. */
window.HORDE_WORLD = {
  dungeonSources: [
    { label: 'Blizzard: nové dungeony', url: 'https://worldofwarcraft.blizzard.com/en-us/news/24301455/' },
    { label: 'Komunitní databáze výbavy', url: 'https://github.com/gBlaku/wow-forever-kb' }
  ],
  legacySources: [
    { label: 'Blizzard: Legacy systém', url: 'https://worldofwarcraft.blizzard.com/en-us/news/24307383/get-to-know-the-world-of-warcraft-forever-legacy-system' },
    { label: 'Komunitní seznam výzev', url: 'https://forever-tavern.com/legacy/' }
  ],
  dungeons: [
    {id:'rfc',name:'Ragefire Chasm',min:13,max:18,place:'Orgrimmar, Cleft of Shadow',zones:['Ragefire Chasm'],legacy:'rfc'},
    {id:'hall',name:'Hall of Thanes',min:13,max:18,place:'Pod Ironforge, Dun Morogh — území Alliance',zones:['Hall of Thanes','The Hall of Thanes'],legacy:'rfc'},
    {id:'ruins',name:'Ruins of Lordaeron',min:15,max:20,place:'Ruiny nad Undercity, Tirisfal Glades',zones:['Ruins of Lordaeron'],legacy:'ruins'},
    {id:'wc',name:'Wailing Caverns',min:17,max:24,place:'The Barrens, jihozápadně od Crossroads',zones:['Wailing Caverns'],legacy:'wc'},
    {id:'deadmines',name:'The Deadmines',min:17,max:26,place:'Moonbrook, Westfall — území Alliance',zones:['The Deadmines','Deadmines'],legacy:'deadmines'},
    {id:'sfk',name:'Shadowfang Keep',min:22,max:30,place:'Silverpine Forest, jižně od The Sepulcher',zones:['Shadowfang Keep'],legacy:'sfk'},
    {id:'bfd',name:'Blackfathom Deeps',min:24,max:32,place:'Severozápad Ashenvale, pobřeží Zoram',zones:['Blackfathom Deeps'],legacy:'bfd'},
    {id:'stockades',name:'The Stockade',min:24,max:32,place:'Stormwind City — nepřátelské město pro Hordu',zones:['The Stockade','The Stockades','Stormwind Stockade']},
    {id:'wetlands',name:'Excavation Site: Wetlands',min:24,max:29,place:'Wetlands, nad Whelgar’s Excavation',zones:['Excavation Site: Wetlands','Excavation Site'],legacy:'wetlands'},
    {id:'dalaran',name:'City of Dalaran',min:28,max:33,place:'Alterac Mountains; vstup kanalizací, pro Hordu klíčový quest v Tarren Mill',zones:['City of Dalaran'],legacy:'dalaran'},
    {id:'gnomer',name:'Gnomeregan',min:29,max:38,place:'Dun Morogh, západně od Ironforge',zones:['Gnomeregan'],legacy:'gnomer'},
    {id:'rfk',name:'Razorfen Kraul',min:29,max:38,place:'Jih The Barrens u hranice s Thousand Needles',zones:['Razorfen Kraul'],legacy:'rfk'},
    {id:'sm-graveyard',name:'Scarlet Monastery: Graveyard',min:30,max:38,place:'Tirisfal Glades, severovýchodně od Undercity',zones:['Scarlet Monastery','Scarlet Monastery: Graveyard'],bosses:['Interrogator Vishas','Bloodmage Thalnos','Azshir the Sleepless','Fallen Champion','Ironspine'],legacy:'sm-graveyard'},
    {id:'sm-library',name:'Scarlet Monastery: Library',min:33,max:41,place:'Tirisfal Glades, severovýchodně od Undercity',zones:['Scarlet Monastery','Scarlet Monastery: Library'],bosses:['Houndmaster Loksey','Arcanist Doan'],legacy:'sm-library'},
    {id:'sm-armory',name:'Scarlet Monastery: Armory',min:36,max:44,place:'Tirisfal Glades, Scarlet Monastery; je potřeba klíč',zones:['Scarlet Monastery','Scarlet Monastery: Armory'],bosses:['Herod'],legacy:'sm-armory'},
    {id:'drowned',name:'The Drowned City',min:35,max:40,place:'Pod vodou u pobřeží Stranglethorn Vale, západně od Grom’golu',zones:['The Drowned City','Drowned City'],legacy:'drowned'},
    {id:'sm-cathedral',name:'Scarlet Monastery: Cathedral',min:38,max:46,place:'Tirisfal Glades, Scarlet Monastery; je potřeba klíč',zones:['Scarlet Monastery','Scarlet Monastery: Cathedral'],bosses:['High Inquisitor Whitemane','Scarlet Commander Mograine'],legacy:'sm-cathedral'},
    {id:'rfd',name:'Razorfen Downs',min:37,max:46,place:'Jih The Barrens u hranice s Thousand Needles',zones:['Razorfen Downs'],legacy:'rfd'},
    {id:'kroldok',name:"Krol'dok Stronghold",min:40,max:45,place:'Riverglades, opevnění ogrů',zones:["Krol'dok Stronghold","Krol’dok Stronghold"],legacy:'kroldok'},
    {id:'uldaman',name:'Uldaman',min:41,max:51,place:'Sever Badlands, vykopávky v horách',zones:['Uldaman'],legacy:'uldaman'},
    {id:'zf',name:"Zul'Farrak",min:44,max:54,place:'Severozápad Tanaris, v poušti',zones:["Zul'Farrak","Zul’Farrak"],legacy:'zf'},
    {id:'maraudon',name:'Maraudon',min:46,max:55,place:'Desolace, Valley of Spears',zones:['Maraudon'],legacy:'maraudon'},
    {id:'alcaz',name:'Alcaz Prison',min:48,max:53,place:'Alcaz Island, Dustwallow Marsh',zones:['Alcaz Prison'],legacy:'alcaz'},
    {id:'temple',name:"The Temple of Atal'Hakkar",min:50,max:60,place:'Swamp of Sorrows, potopený chrám uprostřed jezera',zones:["The Temple of Atal'Hakkar","Temple of Atal'Hakkar",'Sunken Temple'],legacy:'temple'},
    {id:'brd',name:'Blackrock Depths',min:52,max:60,place:'Uvnitř Blackrock Mountain mezi Searing Gorge a Burning Steppes',zones:['Blackrock Depths'],legacy:'brd'},
    {id:'blackmaw',name:'Blackmaw Hold',min:55,max:60,place:'Azshara, uzavřené město furbolgů',zones:['Blackmaw Hold'],legacy:'blackmaw'},
    {id:'brs',name:'Blackrock Spire: Lower / Upper',min:55,max:60,place:'Blackrock Mountain; Lower a Upper jsou oddělené části',zones:['Blackrock Spire','Lower Blackrock Spire','Upper Blackrock Spire'],legacy:'lbrs'},
    {id:'diremaul',name:'Dire Maul: East / West / North',min:54,max:60,place:'Feralas, ruiny severně od Camp Mojache',zones:['Dire Maul','Dire Maul East','Dire Maul West','Dire Maul North'],legacy:'dire-east'},
    {id:'scholo',name:'Scholomance',min:58,max:60,place:'Western Plaguelands, ostrov Caer Darrow',zones:['Scholomance'],legacy:'scholo'},
    {id:'strath',name:'Stratholme: Live / Dead',min:58,max:60,place:'Sever Eastern Plaguelands; živá a nemrtvá strana',zones:['Stratholme'],legacy:'strath-live'},
    {id:'shaper',name:"Shaper's Terrace",min:58,max:60,place:'Severní svahy Un’Goro Crater',zones:["Shaper's Terrace","The Shaper's Terrace"],legacy:'shaper'}
  ],
  classes: ['Warrior','Paladin','Hunter','Rogue','Priest','Shaman','Mage','Warlock','Druid'],
  professions: ['Alchemy','Blacksmithing','Enchanting','Engineering','Leatherworking','Tailoring'],
  professionLabels: {Alchemy:'Alchemy',Blacksmithing:'Blacksmithing',Enchanting:'Enchanting',Engineering:'Engineering',Leatherworking:'Leatherworking',Tailoring:'Tailoring'},
  dungeonSteps: {
    novice: [
      ['rfc','Ragefire Chasm (Horda) / Hall of Thanes (Alliance)'],
      ['ruins','Ruins of Lordaeron'],['wc','Wailing Caverns'],['deadmines','The Deadmines'],
      ['sfk','Shadowfang Keep'],['wetlands','Excavation Site: Wetlands']
    ],
    experienced: [
      ['dalaran','City of Dalaran'],['bfd','Blackfathom Deeps'],['gnomer','Gnomeregan'],
      ['drowned','The Drowned City'],['sm-graveyard','Scarlet Monastery: Graveyard'],
      ['sm-library','Scarlet Monastery: Library'],['sm-armory','Scarlet Monastery: Armory'],
      ['sm-cathedral','Scarlet Monastery: Cathedral'],['rfk','Razorfen Kraul'],['kroldok',"Krol'dok Stronghold"]
    ],
    master: [
      ['rfd','Razorfen Downs'],['uldaman','Uldaman'],['zf',"Zul'Farrak"],['maraudon','Maraudon'],
      ['alcaz','Alcaz Prison'],['temple',"The Temple of Atal'Hakkar"],['brd','Blackrock Depths'],
      ['blackmaw','Blackmaw Hold'],['lbrs','Lower Blackrock Spire'],['ubrs','Upper Blackrock Spire'],
      ['scholo','Scholomance'],['strath-live','Stratholme: Live'],['strath-dead','Stratholme: Dead'],
      ['dire-east','Dire Maul: East'],['dire-north','Dire Maul: North'],['dire-west','Dire Maul: West'],
      ['shaper',"The Shaper's Terrace"]
    ]
  },
  raidSteps: {
    hyjal: ['Bandalar','Ancient of Decay','Time-Lost Battalion','Sylvestris Dusksong','Old Gloomlurker','Gharalis the Abyssal','Kathris the Haunted','Anara Chillwind','Elder Minderel','Tracker Stillwind','Council of Thorns','Nythus the Dreambound','The Wild King'],
    barrow: ['Chillhowl','Elder Tangleclaw','Khalith the Dreadspinner','Well of Sorrow','Amethrax',"Del'lynar Songwood",'Ravus and Darlissa','Sonya Darkhallow']
  }
};
