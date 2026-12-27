// Verses from the King James Version, which is in the public domain.
// Each line is a reference, a bar, then the verse. Every one can be told apart from
// similar wording elsewhere, so a question only has one right answer.
const famous=`
Genesis 1:1|In the beginning God created the heaven and the earth.
Genesis 1:3|And God said, Let there be light: and there was light.
Genesis 1:27|So God created man in his own image, in the image of God created he him; male and female created he them.
Exodus 3:14|And God said unto Moses, I AM THAT I AM: and he said, Thus shalt thou say unto the children of Israel, I AM hath sent me unto you.
Joshua 1:9|Have not I commanded thee? Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.
Ruth 1:16|And Ruth said, Intreat me not to leave thee, or to return from following after thee: for whither thou goest, I will go; and where thou lodgest, I will lodge: thy people shall be my people, and thy God my God:
Job 1:21|And said, Naked came I out of my mother's womb, and naked shall I return thither: the LORD gave, and the LORD hath taken away; blessed be the name of the LORD.
Psalms 23:1|The LORD is my shepherd; I shall not want.
Psalms 46:10|Be still, and know that I am God: I will be exalted among the heathen, I will be exalted in the earth.
Psalms 119:105|Thy word is a lamp unto my feet, and a light unto my path.
Proverbs 3:5|Trust in the LORD with all thine heart; and lean not unto thine own understanding.
Proverbs 22:6|Train up a child in the way he should go: and when he is old, he will not depart from it.
Ecclesiastes 3:1|To every thing there is a season, and a time to every purpose under the heaven:
Isaiah 9:6|For unto us a child is born, unto us a son is given: and the government shall be upon his shoulder: and his name shall be called Wonderful, Counsellor, The mighty God, The everlasting Father, The Prince of Peace.
Isaiah 40:31|But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.
Jeremiah 29:11|For I know the thoughts that I think toward you, saith the LORD, thoughts of peace, and not of evil, to give you an expected end.
Jonah 1:17|Now the LORD had prepared a great fish to swallow up Jonah. And Jonah was in the belly of the fish three days and three nights.
Micah 6:8|He hath shewed thee, O man, what is good; and what doth the LORD require of thee, but to do justly, and to love mercy, and to walk humbly with thy God?
Matthew 5:9|Blessed are the peacemakers: for they shall be called the children of God.
Matthew 11:28|Come unto me, all ye that labour and are heavy laden, and I will give you rest.
Matthew 28:19|Go ye therefore, and teach all nations, baptizing them in the name of the Father, and of the Son, and of the Holy Ghost:
Luke 2:11|For unto you is born this day in the city of David a Saviour, which is Christ the Lord.
Luke 23:34|Then said Jesus, Father, forgive them; for they know not what they do. And they parted his raiment, and cast lots.
John 1:1|In the beginning was the Word, and the Word was with God, and the Word was God.
John 3:16|For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.
John 11:35|Jesus wept.
John 14:6|Jesus saith unto him, I am the way, the truth, and the life: no man cometh unto the Father, but by me.
Acts 2:38|Then Peter said unto them, Repent, and be baptized every one of you in the name of Jesus Christ for the remission of sins, and ye shall receive the gift of the Holy Ghost.
Romans 3:23|For all have sinned, and come short of the glory of God;
Romans 6:23|For the wages of sin is death; but the gift of God is eternal life through Jesus Christ our Lord.
Romans 8:28|And we know that all things work together for good to them that love God, to them who are the called according to his purpose.
1 Corinthians 13:4|Charity suffereth long, and is kind; charity envieth not; charity vaunteth not itself, is not puffed up,
1 Corinthians 13:13|And now abideth faith, hope, charity, these three; but the greatest of these is charity.
Galatians 5:22|But the fruit of the Spirit is love, joy, peace, longsuffering, gentleness, goodness, faith,
Ephesians 2:8|For by grace are ye saved through faith; and that not of yourselves: it is the gift of God:
Ephesians 6:11|Put on the whole armour of God, that ye may be able to stand against the wiles of the devil.
Philippians 4:6|Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.
Philippians 4:13|I can do all things through Christ which strengtheneth me.
2 Timothy 1:7|For God hath not given us the spirit of fear; but of power, and of love, and of a sound mind.
Hebrews 11:1|Now faith is the substance of things hoped for, the evidence of things not seen.
James 2:17|Even so faith, if it hath not works, is dead, being alone.
1 Peter 5:7|Casting all your care upon him; for he careth for you.
1 John 4:8|He that loveth not knoweth not God; for God is love.
Revelation 3:20|Behold, I stand at the door, and knock: if any man hear my voice, and open the door, I will come in to him, and will sup with him, and he with me.
Revelation 22:13|I am Alpha and Omega, the beginning and the end, the first and the last.
`
const niche=`
Genesis 5:24|And Enoch walked with God: and he was not; for God took him.
Genesis 19:26|But his wife looked back from behind him, and she became a pillar of salt.
Exodus 17:11|And it came to pass, when Moses held up his hand, that Israel prevailed: and when he let down his hand, Amalek prevailed.
Leviticus 17:11|For the life of the flesh is in the blood: and I have given it to you upon the altar to make an atonement for your souls: for it is the blood that maketh an atonement for the soul.
Leviticus 19:32|Thou shalt rise up before the hoary head, and honour the face of the old man, and fear thy God: I am the LORD.
Numbers 6:24|The LORD bless thee, and keep thee:
Numbers 22:28|And the LORD opened the mouth of the ass, and she said unto Balaam, What have I done unto thee, that thou hast smitten me these three times?
Deuteronomy 29:29|The secret things belong unto the LORD our God: but those things which are revealed belong unto us and to our children for ever, that we may do all the words of this law.
Deuteronomy 34:7|And Moses was an hundred and twenty years old when he died: his eye was not dim, nor his natural force abated.
Joshua 10:12|Then spake Joshua to the LORD in the day when the LORD delivered up the Amorites before the children of Israel, and he said in the sight of Israel, Sun, stand thou still upon Gibeon; and thou, Moon, in the valley of Ajalon.
Judges 15:16|And Samson said, With the jawbone of an ass, heaps upon heaps, with the jaw of an ass have I slain a thousand men.
Ruth 2:12|The LORD recompense thy work, and a full reward be given thee of the LORD God of Israel, under whose wings thou art come to trust.
1 Samuel 17:50|So David prevailed over the Philistine with a sling and with a stone, and smote the Philistine, and slew him; but there was no sword in the hand of David.
2 Samuel 12:7|And Nathan said to David, Thou art the man. Thus saith the LORD God of Israel, I anointed thee king over Israel, and I delivered thee out of the hand of Saul;
1 Kings 3:25|And the king said, Divide the living child in two, and give half to the one, and half to the other.
1 Kings 19:12|And after the earthquake a fire; but the LORD was not in the fire: and after the fire a still small voice.
2 Kings 2:11|And it came to pass, as they still went on, and talked, that, behold, there appeared a chariot of fire, and horses of fire, and parted them both asunder; and Elijah went up by a whirlwind into heaven.
2 Kings 6:6|And the man of God said, Where fell it? And he shewed him the place. And he cut down a stick, and cast it in thither; and the iron did swim.
1 Chronicles 29:15|For we are strangers before thee, and sojourners, as were all our fathers: our days on the earth are as a shadow, and there is none abiding.
2 Chronicles 7:14|If my people, which are called by my name, shall humble themselves, and pray, and seek my face, and turn from their wicked ways; then will I hear from heaven, and will forgive their sin, and will heal their land.
Ezra 7:10|For Ezra had prepared his heart to seek the law of the LORD, and to do it, and to teach in Israel statutes and judgments.
Nehemiah 6:3|And I sent messengers unto them, saying, I am doing a great work, so that I cannot come down: why should the work cease, whilst I leave it, and come down to you?
Esther 7:10|So they hanged Haman on the gallows that he had prepared for Mordecai. Then was the king's wrath pacified.
Job 19:25|For I know that my redeemer liveth, and that he shall stand at the latter day upon the earth:
Job 38:4|Where wast thou when I laid the foundations of the earth? declare, if thou hast understanding.
Psalms 90:12|So teach us to number our days, that we may apply our hearts unto wisdom.
Psalms 118:24|This is the day which the LORD hath made; we will rejoice and be glad in it.
Psalms 139:14|I will praise thee; for I am fearfully and wonderfully made: marvellous are thy works; and that my soul knoweth right well.
Proverbs 16:18|Pride goeth before destruction, and an haughty spirit before a fall.
Proverbs 26:11|As a dog returneth to his vomit, so a fool returneth to his folly.
Proverbs 27:17|Iron sharpeneth iron; so a man sharpeneth the countenance of his friend.
Ecclesiastes 1:9|The thing that hath been, it is that which shall be; and that which is done is that which shall be done: and there is no new thing under the sun.
Ecclesiastes 4:12|And if one prevail against him, two shall withstand him; and a threefold cord is not quickly broken.
Song of Solomon 2:1|I am the rose of Sharon, and the lily of the valleys.
Song of Solomon 8:7|Many waters cannot quench love, neither can the floods drown it: if a man would give all the substance of his house for love, it would utterly be contemned.
Isaiah 6:8|Also I heard the voice of the Lord, saying, Whom shall I send, and who will go for us? Then said I, Here am I; send me.
Isaiah 55:8|For my thoughts are not your thoughts, neither are your ways my ways, saith the LORD.
Jeremiah 13:23|Can the Ethiopian change his skin, or the leopard his spots? then may ye also do good, that are accustomed to do evil.
Jeremiah 17:9|The heart is deceitful above all things, and desperately wicked: who can know it?
Lamentations 3:22|It is of the LORD's mercies that we are not consumed, because his compassions fail not.
Ezekiel 37:3|And he said unto me, Son of man, can these bones live? And I answered, O Lord GOD, thou knowest.
Daniel 3:25|He answered and said, Lo, I see four men loose, walking in the midst of the fire, and they have no hurt; and the form of the fourth is like the Son of God.
Daniel 5:25|And this is the writing that was written, MENE, MENE, TEKEL, UPHARSIN.
Hosea 8:7|For they have sown the wind, and they shall reap the whirlwind: it hath no stalk: the bud shall yield no meal: if so be it yield, the strangers shall swallow it up.
Joel 3:10|Beat your plowshares into swords, and your pruninghooks into spears: let the weak say, I am strong.
Amos 3:3|Can two walk together, except they be agreed?
Amos 5:24|But let judgment run down as waters, and righteousness as a mighty stream.
Obadiah 1:4|Though thou exalt thyself as the eagle, and though thou set thy nest among the stars, thence will I bring thee down, saith the LORD.
Jonah 2:10|And the LORD spake unto the fish, and it vomited out Jonah upon the dry land.
Micah 5:2|But thou, Bethlehem Ephratah, though thou be little among the thousands of Judah, yet out of thee shall he come forth unto me that is to be ruler in Israel; whose goings forth have been from of old, from everlasting.
Nahum 1:7|The LORD is good, a strong hold in the day of trouble; and he knoweth them that trust in him.
Habakkuk 2:2|And the LORD answered me, and said, Write the vision, and make it plain upon tables, that he may run that readeth it.
Zephaniah 3:17|The LORD thy God in the midst of thee is mighty; he will save, he will rejoice over thee with joy; he will rest in his love, he will joy over thee with singing.
Haggai 2:8|The silver is mine, and the gold is mine, saith the LORD of hosts.
Zechariah 4:6|Then he answered and spake unto me, saying, This is the word of the LORD unto Zerubbabel, saying, Not by might, nor by power, but by my spirit, saith the LORD of hosts.
Malachi 3:6|For I am the LORD, I change not; therefore ye sons of Jacob are not consumed.
Matthew 7:6|Give not that which is holy unto the dogs, neither cast ye your pearls before swine, lest they trample them under their feet, and turn again and rend you.
Mark 14:51|And there followed him a certain young man, having a linen cloth cast about his naked body; and the young men laid hold on him:
Luke 19:4|And he ran before, and climbed up into a sycomore tree to see him: for he was to pass that way.
John 8:32|And ye shall know the truth, and the truth shall make you free.
Acts 20:9|And there sat in a window a certain young man named Eutychus, being fallen into a deep sleep: and as Paul was long preaching, he sunk down with sleep, and fell down from the third loft, and was taken up dead.
Romans 5:8|But God commendeth his love toward us, in that, while we were yet sinners, Christ died for us.
1 Corinthians 15:33|Be not deceived: evil communications corrupt good manners.
2 Corinthians 9:7|Every man according as he purposeth in his heart, so let him give; not grudgingly, or of necessity: for God loveth a cheerful giver.
Galatians 6:9|And let us not be weary in well doing: for in due season we shall reap, if we faint not.
Ephesians 4:26|Be ye angry, and sin not: let not the sun go down upon your wrath:
Philippians 3:14|I press toward the mark for the prize of the high calling of God in Christ Jesus.
Colossians 3:23|And whatsoever ye do, do it heartily, as to the Lord, and not unto men;
1 Thessalonians 5:17|Pray without ceasing.
2 Thessalonians 3:10|For even when we were with you, this we commanded you, that if any would not work, neither should he eat.
1 Timothy 6:10|For the love of money is the root of all evil: which while some coveted after, they have erred from the faith, and pierced themselves through with many sorrows.
2 Timothy 4:7|I have fought a good fight, I have finished my course, I have kept the faith:
Titus 1:15|Unto the pure all things are pure: but unto them that are defiled and unbelieving is nothing pure; but even their mind and conscience is defiled.
Philemon 1:16|Not now as a servant, but above a servant, a brother beloved, specially to me, but how much more unto thee, both in the flesh, and in the Lord?
Hebrews 13:2|Be not forgetful to entertain strangers: for thereby some have entertained angels unawares.
James 4:7|Submit yourselves therefore to God. Resist the devil, and he will flee from you.
1 Peter 5:8|Be sober, be vigilant; because your adversary the devil, as a roaring lion, walketh about, seeking whom he may devour:
2 Peter 3:8|But, beloved, be not ignorant of this one thing, that one day is with the Lord as a thousand years, and a thousand years as one day.
1 John 1:9|If we confess our sins, he is faithful and just to forgive us our sins, and to cleanse us from all unrighteousness.
2 John 1:6|And this is love, that we walk after his commandments. This is the commandment, That, as ye have heard from the beginning, ye should walk in it.
3 John 1:4|I have no greater joy than to hear that my children walk in truth.
Jude 1:24|Now unto him that is able to keep you from falling, and to present you faultless before the presence of his glory with exceeding joy,
Revelation 3:16|So then because thou art lukewarm, and neither cold nor hot, I will spue thee out of my mouth.
Revelation 21:4|And God shall wipe away all tears from their eyes; and there shall be no more death, neither sorrow, nor crying, neither shall there be any more pain: for the former things are passed away.
`
const parse=text=>text.trim().split('\n').map(line=>{
  const [place,verse]=line.split('|'),[,book,chapter,number]=place.match(/^(.+) (\d+):(\d+)$/)
  return {book,chapter:+chapter,verse:+number,text:verse}
})
export const verseLists={famous:parse(famous),niche:parse(niche)}
