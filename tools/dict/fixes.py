# Hand corrections. Keys: ('n' noun, 'a' adjective, 'v' verb, 'x' other, lemma)
def _p(kind, text):
    out = {}
    for line in text.strip().splitlines():
        if '=' in line:
            k, v = line.split('=', 1); out[(kind, k.strip())] = v.strip()
    return out
FIX = {}
FIX.update(_p('n', '''
человек=person, man; люди = people
время=time
день=day
город=town, city
дом=house, home
сила=strength, power
игра=game, play
дело=matter, business, thing
мир=world; peace
раз=time (один раз = once)
имя=first name
женщина=woman
вид=view, look; kind
рука=hand, arm
нога=leg, foot
голова=head
лицо=face; person
пора=time, season
голос=voice; vote
квартира=flat, apartment
девушка=girl, young woman; girlfriend
парень=guy, young man; boyfriend
девочка=little girl
мальчик=boy
муж=husband
жена=wife
край=edge; region
номер=number; hotel room
свет=light; world
век=century; lifetime
бой=fight, battle
граница=border; за границей = abroad
вагон=carriage (train)
вокзал=railway station
поезд=train
сон=sleep; dream (at night)
мечта=dream, wish
слеза=tear
дорога=road, way
путь=way, path
миг=moment, instant
колонка=loudspeaker; column
маяк=lighthouse
сеть=net; network
невеста=bride, fiancée
счастье=happiness, luck
роман=novel; love affair
взгляд=look, glance
рельс=rail
фонарь=streetlight, lantern
ученик=pupil, student
черновик=draft, rough copy
полоса=stripe, streak; lane
событие=event
любитель=lover of, fan; amateur
сестра=sister
письмо=letter
комната=room
минута=minute
окно=window
река=river
гора=mountain, hill
звезда=star
сумка=bag
конверт=envelope
адрес=address
записка=note
сосед=neighbour (man)
соседка=neighbour (woman)
проводница=carriage attendant (woman)
проводник=carriage attendant, guide
вещь=thing
площадь=square (place); area
фотография=photo, picture
случай=case, chance, event
место=place, seat
сторона=side
история=story; history
работа=work, job
жизнь=life
любовь=love
кровь=blood
ключ=key; spring (water)
билет=ticket
стол=table, desk
магазин=shop
подруга=friend (woman)
друг=friend; друг друга = each other
ребята=guys, kids
вечеринка=party
хозяин=owner, landlord
хозяйка=owner, landlady, hostess
сообщение=message
отношение=attitude; отношения = relationship
встреча=meeting
разговор=conversation
конец=end
начало=beginning
год=year; лет = years
шаг=step
круг=circle
внук=grandson; внуки = grandchildren
поколение=generation
вывеска=sign (shop, street)
огонь=fire, light
видеоигра=video game
стюардесса=stewardess, flight attendant
одиночество=loneliness
расставание=breakup, parting
карантин=quarantine, lockdown
съёмка=filming, shoot
будущее=the future
прошлое=the past
любимая=beloved, darling (woman)
любимый=beloved, darling (man)
бывшая=ex (woman)
бывший=ex (man)
царица=tsarina, queen
хит=hit
клип=music video
певец=singer (man)
певица=singer (woman)
песня=song
музыка=music
слово=word
страна=country
глаз=eye
сердце=heart
душа=soul
рада=council (Ukraine)
'''))
FIX.update(_p('a', '''
большой=big
маленький=small, little
хороший=good
великий=great
последний=last, latest
должный=должен = must, have to
главный=main
настоящий=real, true; present
простой=simple, easy
дорогой=dear; expensive
любимый=favourite, beloved
пустой=empty
чужой=someone else's; strange
взрослый=grown-up, adult
сильный=strong
знакомый=familiar; an acquaintance
хитрый=cunning, sly
сердечный=warm, of the heart
острый=sharp; spicy
российский=Russian (of Russia)
русский=Russian
счастливый=happy, lucky
полный=full
живой=alive, lively
согласный=согласен = I agree
лучший=best, better
первый=first
другой=other, different
новый=new
молодой=young
старый=old
красивый=beautiful
правый=right; прав = he is right
каждый=every, each
который=which, who
какой=what kind of, which
такой=such, so
самый=the most
целый=whole
никакой=no … at all (нет никаких планов)
бывший=former, ex-
разный=different, various
ночной=night (adj)
похожий=similar; похож на = looks like
ласковый=tender, affectionate
громкий=loud
грустный=sad
странный=strange
далёкий=far, distant
близкий=close, near
поздний=late
ранний=early
свободный=free
белый=white
чёрный=black
красный=red
яркий=bright
готовый=ready
важный=important
следующий=next
прошлый=last, past
будущий=future, next
нужный=needed; мне нужен = I need
должен=must, have to
личный=personal
лишний=extra, unnecessary
общий=common, shared
способный=able, gifted
больной=ill, sick; patient
смешной=funny
серьёзный=serious
спокойный=calm
сложный=complicated, difficult
трудный=difficult
лёгкий=easy; light
быстрый=fast, quick
известный=famous, well-known
интересный=interesting
вкусный=tasty
тёплый=warm
холодный=cold
горячий=hot
родной=native, dear, one's own
двоюродный=cousin (двоюродный брат)
'''))
FIX.update(_p('v', '''
быть=be
говорить=speak, say, talk
сказать=say, tell
знать=know
стать=become; begin
мочь=can, be able to
смочь=manage to, be able to
хотеть=want
являться=be, appear
иметь=have
понять=understand
понимать=understand
нравиться=please: мне нравится = I like
понравиться=please: мне понравилось = I liked
хотеться=мне хочется = I feel like
уйти=leave (on foot)
уехать=leave (by vehicle)
ехать=go, ride (by vehicle, now)
ездить=go, travel (by vehicle, regularly)
поехать=set off, go (by vehicle)
приехать=arrive, come (by vehicle)
прийти=come, arrive (on foot)
приходить=come, arrive (on foot)
пойти=set off, go (on foot)
идти=go (on foot), walk
ходить=go, walk (regularly)
подойти=come up to; suit
выйти=go out, get off
выходить=go out, get off
войти=enter, go in
плакать=cry, weep
любить=love, like
смотреть=watch, look
посмотреть=have a look, watch
ждать=wait for, expect
подождать=wait a while
верить=believe, trust
вернуться=come back, return
вернуть=give back, return
остаться=stay, remain
оставаться=stay, remain
оставить=leave (something)
покинуть=leave, abandon
забыть=forget
забывать=forget
помнить=remember
вспомнить=recall, remember
скучать=miss (по + dative); be bored
дышать=breathe
петь=sing
спеть=sing (once, to the end)
уснуть=fall asleep
мечтать=dream, wish
найти=find
искать=look for
помочь=help
помогать=help
проситься=ask to be let in or back
прислать=send
отправить=send
попадать=hit; get into
попасть=hit; get into
тратить=spend, waste
ссориться=quarrel, argue
мириться=make up (after a quarrel)
помириться=make up (after a quarrel)
казаться=seem
получиться=work out, turn out
получить=get, receive
получать=get, receive
бояться=be afraid of (+ genitive)
чувствовать=feel
решить=decide; solve
спросить=ask (a question)
спрашивать=ask (a question)
просить=ask for, request
попросить=ask for, request
давать=give; давай = let's
дать=give
взять=take
брать=take
звонить=call, phone (+ dative)
позвонить=call, phone (+ dative)
писать=write
написать=write
читать=read
сидеть=sit
стоять=stand
стоить=cost, be worth
жить=live
работать=work
думать=think
подумать=think for a moment
начать=begin
начинать=begin
кончиться=end, run out
уметь=know how to, can
учить=learn, teach
учиться=study, learn
научить=teach (+ dative of the skill)
научиться=learn how to
умереть=die
умирать=die
спать=sleep
проснуться=wake up
встать=get up, stand up
узнать=find out; recognise
жалеть=regret (о + prep.); pity
наслаждаться=enjoy (+ instrumental)
заниматься=do, practise (+ instrumental)
сравнивать=compare
сниматься=be filmed, act in
снять=take off; film; rent
звучать=sound
слушать=listen to
слышать=hear
услышать=hear (once)
смеяться=laugh
улыбаться=smile
улыбнуться=smile (once)
танцевать=dance
летать=fly (regularly)
лететь=fly (now)
полететь=fly off, set off (by air)
падать=fall
упасть=fall (once)
бежать=run (now)
держать=hold, keep
открыть=open
закрыть=close
купить=buy
покупать=buy
спешить=hurry
устать=get tired
торопиться=hurry
опоздать=be late
опаздывать=be late
проверить=check
показать=show
показывать=show
ответить=answer
отвечать=answer
обещать=promise
случиться=happen
происходить=happen
обнять=hug
целовать=kiss
любоваться=admire (+ instrumental)
вырасти=grow up
менять=change, swap
меняться=change
изменить=change; be unfaithful
потерять=lose
терять=lose
кончать=finish
закончить=finish
заканчивать=finish
сделать=do, make
делать=do, make
видеть=see
увидеть=see, catch sight of
молчать=be silent
замолчать=fall silent
петь=sing
путешествовать=travel
гулять=go for a walk
рассказать=tell (a story)
рассказывать=tell (a story)
объяснить=explain
перевести=translate; transfer
простить=forgive
прощать=forgive
попрощаться=say goodbye
познакомиться=meet, get to know
встретить=meet (by chance), pick up
встретиться=meet (by arrangement)
достать=take out; get hold of
положить=put (lying flat)
поставить=put (standing)
везти=take, carry (by vehicle); мне везёт = I'm lucky
повезти=мне повезло = I was lucky
привезти=bring (by vehicle)
принести=bring (on foot)
нести=carry (on foot)
вести=lead, take; drive
стучать=knock
постучать=knock (a few times)
позвать=call, invite
звать=call; меня зовут = my name is
приглашать=invite
пригласить=invite
'''))
FIX.update(_p('x', '''
больно=painfully; it hurts
поздно=late
рано=early
хорошо=well, good, okay
плохо=badly
громко=loudly
тихо=quietly
быстро=quickly
медленно=slowly
долго=for a long time
давно=long ago, for a long time
недавно=recently
далеко=far away
близко=close by
высоко=high up
легко=easily; it's easy
трудно=hard, it's difficult
холодно=it's cold
тепло=it's warm
жарко=it's hot
грустно=sadly; it's sad
весело=cheerfully; it's fun
страшно=it's scary; мне страшно = I'm scared
странно=strangely; it's strange
интересно=it's interesting; I wonder
скучно=it's boring
приятно=it's pleasant, nice
важно=it's important
правда=it's true; really
вполне=quite, fully
особенно=especially
обычно=usually
точно=exactly, for sure
никак=in no way, not at all
как-то=somehow; once
где-то=somewhere
куда-то=somewhere (direction)
когда-то=once, at some time
почему-то=for some reason
когда-нибудь=some day
где-нибудь=anywhere, somewhere
куда-нибудь=anywhere, somewhere (direction)
слепо=blindly
'''))
DROP_NOUN = {'уж', 'пря', 'лета', 'тута', 'г-жа', 'м-м', 'втора', 'вод', 'миро', 'новое', 'динамо-машина', 'некоторые', 'тест-система', 'город-герой', 'ничего', 'частность', 'второе'}
DROP_ADJ = {'двух', 'основный'}
DROP_VERB = {'почесть', 'частить'}
NOUN_FORMS = {
 'год': {'a':"год",'b':"го'да",'c':"го'ду",'d':"год",'e':"го'дом",'f':"го'де",'m':"году'",'g':"го'ды,года'",'h':"лет,годо'в",'i':"года'м",'j':"го'ды,года'",'k':"года'ми",'l':"года'х"},
}
VERB_FORMS = {
 'быть': {'f':"бу'ду",'g':"бу'дешь",'h':"бу'дет",'i':"бу'дем",'j':"бу'дете",'k':"бу'дут"},
}
PARTNER = {'быть': [], 'идти': ['пойти'], 'ехать': ['поехать'], 'говорить': ['сказать', 'поговорить'], 'сказать': ['говорить'], 'плакать': ['заплакать'], 'петь': ['спеть'], 'покинуть': ['покидать'], 'любить': ['полюбить'], 'писать': ['написать'], 'читать': ['прочитать'], 'смотреть': ['посмотреть'], 'делать': ['сделать'], 'звонить': ['позвонить'], 'ждать': ['подождать'], 'брать': ['взять'], 'взять': ['брать'], 'мочь': ['смочь'], 'хотеть': ['захотеть'], 'видеть': ['увидеть'], 'слышать': ['услышать'], 'думать': ['подумать'], 'понять': ['понимать'], 'понимать': ['понять']}
KEEP_SHORT = {'должный', 'согласный'}
EXTRA_VERBS = {
 'кайфовать': ('have a great time, enjoy (slang)', 'i', {'a':"кайфова'ть",'b':"кайфова'л",'c':"кайфова'ла",'d':"кайфова'ло",'e':"кайфова'ли",'f':"кайфу'ю",'g':"кайфу'ешь",'h':"кайфу'ет",'i':"кайфу'ем",'j':"кайфу'ете",'k':"кайфу'ют",'l':"кайфу'й",'m':"кайфу'йте"}),
 'тусоваться': ('hang out, party (slang)', 'i', {'a':"тусова'ться",'b':"тусова'лся",'c':"тусова'лась",'d':"тусова'лось",'e':"тусова'лись",'f':"тусу'юсь",'g':"тусу'ешься",'h':"тусу'ется",'i':"тусу'емся",'j':"тусу'етесь",'k':"тусу'ются",'l':"тусу'йся",'m':"тусу'йтесь"}),
 'залипнуть': ('get stuck, get hooked (slang)', 'p', {'a':"зали'пнуть",'b':"зали'п",'c':"зали'пла",'d':"зали'пло",'e':"зали'пли",'f':"зали'пну",'g':"зали'пнешь",'h':"зали'пнет",'i':"зали'пнем",'j':"зали'пнете",'k':"зали'пнут"}),
}
EXTRA_X = {}
def _reg(stem, kind, gloss, meta):
    """Regular nouns: stem with ' after the stressed vowel."""
    T = {'m': "|а|у||ом|е|ы|ов|ам|ы|ами|ах", 'f': "а|ы|е|у|ой|е|ы||ам|ы|ами|ах", 'fk': "ка|ки|ке|ку|кой|ке|ки|ок|кам|ки|ками|ках",
         'mk': "|а|у||ом|е|и|ов|ам|и|ами|ах", 'mi': "й|я|ю|й|ем|е|и|ев|ям|и|ями|ях"}[kind]
    return ('|'.join(stem + e for e in T.split('|')), meta, gloss)
EXTRA_NOUNS = {
 'кайф': _reg("кайф", 'm', 'pleasure, a buzz (slang); в кайф = great fun', 'm'),
 'чат': _reg("чат", 'm', 'chat (group)', 'm'),
 'любимка': _reg("люби'м", 'fk', 'sweetheart (playful)', 'fa'),
 'тусовка': _reg("тусо'в", 'fk', 'party, hangout (slang)', 'f'),
 'рейв': _reg("рейв", 'm', 'rave', 'm'),
 'трек': _reg("трек", 'mk', 'track (music)', 'm'),
 'хайп': _reg("хайп", 'm', 'hype', 'm'),
 'краш': ("краш|кра'ша|кра'шу|кра'ша|кра'шем|кра'ше|кра'ши|кра'шей|кра'шам|кра'шей|кра'шами|кра'шах", 'ma', 'crush (person you fancy, slang)'),
 'вайб': _reg("вайб", 'm', 'vibe (slang)', 'm'),
 'лайк': _reg("лайк", 'mk', 'like (online)', 'm'),
 'смартфон': _reg("смартфо'н", 'm', 'smartphone', 'm'),
 'мессенджер': _reg("ме'ссенджер", 'm', 'messaging app', 'm'),
 'прайм': _reg("прайм", 'm', 'prime, best years (slang)', 'm'),
 'питер': _reg("пи'тер", 'm', 'Petersburg (colloquial)', 'm'),
 'венера': _reg("вене'р", 'f', 'Venus', 'f'),
 'юпитер': _reg("юпи'тер", 'm', 'Jupiter', 'm'),
 'сансара': _reg("санса'р", 'f', 'samsara: the cycle of life', 'f'),
 'рэпер': _reg("рэ'пер", 'm', 'rapper', 'ma'),
 'сингл': _reg("сингл", 'm', 'single (music)', 'm'),
 'девчата': ("|||||||девча'т|девча'там|девча'т|девча'тами|девча'тах", 'la', 'girls (colloquial)'),
}
EXTRA_NOUNS['девчата'] = ("||||||девча'та|девча'т|девча'там|девча'т|девча'тами|девча'тах", 'la', 'girls (colloquial)')
EXTRA_NOUNS['рэпер'] = ("рэ'пер|рэ'пера|рэ'перу|рэ'пера|рэ'пером|рэ'пере|рэ'перы|рэ'перов|рэ'перам|рэ'перов|рэ'перами|рэ'перах", 'ma', 'rapper')
STRESS_X = {'чтобы':"что'бы",'потому':"потому'",'поэтому':"поэ'тому",'когда':"когда'",'пока':"пока'",'хотя':"хотя'",'будто':"бу'дто",'словно':"сло'вно",'тоже':"то'же",'также':"та'кже",'зато':"зато'",'если':"е'сли",'или':"и'ли",'между':"ме'жду",'перед':"пе'ред",'через':"че'рез",'сквозь':"сквозь",'после':"по'сле",'кроме':"кро'ме",'около':"о'коло",'вокруг':"вокру'г",'среди':"среди'",'против':"про'тив",'вместо':"вме'сто",'мимо':"ми'мо",'благодаря':"благодаря'",'насчёт':"насчёт",'вдоль':"вдоль",'возле':"во'зле",'внутри':"внутри'",'напротив':"напро'тив",'несмотря':"несмотря'",'ради':"ра'ди",'только':"то'лько",'даже':"да'же",'разве':"ра'зве",'неужели':"неуже'ли",'пусть':"пусть",'пускай':"пуска'й",'давай':"дава'й",'давайте':"дава'йте",'это':"э'то",'именно':"и'менно",'просто':"про'сто",'едва':"едва'",'почти':"почти'",'якобы':"я'кобы",'типа':"ти'па",'можно':"мо'жно",'нельзя':"нельзя'",'надо':"на'до",'нужно':"ну'жно",'пора':"пора'",'его':"его'",'техно':"те'хно",'кафе':"кафе'",'метро':"метро'",'кино':"кино'",'пальто':"пальто'",'радио':"ра'дио",'евро':"е'вро",'такси':"такси'",'видео':"ви'део",'диско':"ди'ско",'караоке':"карао'ке",'хобби':"хо'бби",'фото':"фо'то",'уже':"уже'",'опять':"опя'ть",'снова':"сно'ва",'вновь':"вновь",'здесь':"здесь",'туда':"туда'",'сюда':"сюда'",'куда':"куда'",'откуда':"отку'да",'отсюда':"отсю'да",'оттуда':"отту'да",'никуда':"никуда'",'нигде':"нигде'",'никогда':"никогда'",'всегда':"всегда'",'навсегда':"навсегда'",'иногда':"иногда'",'часто':"ча'сто",'редко':"ре'дко",'сейчас':"сейча'с",'теперь':"тепе'рь",'тогда':"тогда'",'потом':"пото'м",'сразу':"сра'зу",'скоро':"ско'ро",'рядом':"ря'дом",'вместе':"вме'сте",'вдвоём':"вдвоём",'почему':"почему'",'зачем':"заче'м",'очень':"о'чень",'слишком':"сли'шком",'совсем':"совсе'м",'вообще':"вообще'",'конечно':"коне'чно",'наверное':"наве'рное",'наверно':"наве'рно",'может':"мо'жет",'сегодня':"сего'дня",'завтра':"за'втра",'вчера':"вчера'",'утром':"у'тром",'вечером':"ве'чером",'ночью':"но'чью",'летом':"ле'том",'зимой':"зимо'й",'весной':"весно'й",'осенью':"о'сенью",'домой':"домо'й",'дома':"до'ма",'вверх':"вверх",'внизу':"внизу'",'наверху':"наверху'",'вперёд':"вперёд",'назад':"наза'д",'обратно':"обра'тно",'подряд':"подря'д",'наизусть':"наизу'сть",'дважды':"два'жды",'однажды':"одна'жды",'много':"мно'го",'мало':"ма'ло",'немного':"немно'го",'больше':"бо'льше",'меньше':"ме'ньше",'лучше':"лу'чше",'хуже':"ху'же",'дальше':"да'льше",'ближе':"бли'же",'раньше':"ра'ньше",'позже':"по'зже",'впрочем':"впро'чем",'кажется':"ка'жется",'по-русски':"по-ру'сски",'по-моему':"по-мо'ему",'наоборот':"наоборо'т",'всё-таки':"всё-таки",'специально':"специа'льно",'наконец':"наконе'ц",'наконец-то':"наконе'ц-то",'прямо':"пря'мо",'направо':"напра'во",'налево':"нале'во",'пешком':"пешко'м",'ладно':"ла'дно",'спасибо':"спаси'бо",'пожалуйста':"пожа'луйста",'привет':"приве'т",'здравствуйте':"здра'вствуйте",'здравствуй':"здра'вствуй",'увы':"увы'",'ага':"ага'",'сколько':"ско'лько"}

DROP_ACC = {"во'лна"}
def _name(stem, kind, gloss):
    T = {'m': "|а|у|а|ом|е||||||", 'f': "а|ы|е|у|ой|е||||||", 'fy': "я|и|е|ю|ей|е||||||", 'my': "ь|я|ю|я|ем|е||||||"}[kind]
    return ('|'.join((stem + e) if i < 6 else '' for i, e in enumerate(T.split('|'))), ('m' if kind[0] == 'm' else 'f') + 'a', gloss)
EXTRA_NOUNS.update({
 'томас': _name("то'мас", 'm', 'Thomas'), 'кирилл': _name("кири'лл", 'm', 'Kirill'), 'карл': _name("карл", 'm', 'Karl'),
 'борис': ("бори'с|бориса'|борису'|бориса'|бори'сом|бори'се||||||", 'ma', 'Boris'),
 'валентина': _name("валенти'н", 'f', 'Valentina'), 'петровна': ("петро'вна|петро'вны|петро'вне|петро'вну|петро'вной|петро'вне||||||", 'fa', 'Petrovna (patronymic: daughter of Pyotr)'),
 'оля': _name("о'л", 'fy', 'Olya (Olga)'), 'аня': _name("а'н", 'fy', 'Anya (Anna)'), 'костя': _name("ко'ст", 'fy', 'Kostya (Konstantin)'), 'валя': _name("ва'л", 'fy', 'Valya (Valentina)'), 'ваня': _name("ва'н", 'fy', 'Vanya (Ivan)'), 'женя': _name("же'н", 'fy', 'Zhenya (Yevgeny or Yevgenia)'),
 'вика': ("ви'ка|ви'ки|ви'ке|ви'ку|ви'кой|ви'ке||||||", 'fa', 'Vika (Viktoria)'), 'клава': _name("кла'в", 'f', 'Klava (Klavdia)'), 'юлия': ("ю'лия|ю'лии|ю'лии|ю'лию|ю'лией|ю'лии||||||", 'fa', 'Yulia'),
 'баста': _name("ба'ст", 'f', 'Basta (rapper)'),
})
KEEP_NAMES = {'томас','кирилл','карл','борис','валентина','петровна','оля','аня','костя','валя','ваня','женя','вика','клава','юлия','баста'}

PROPER = KEEP_NAMES | {'питер', 'венера', 'юпитер'}
COMMON = {'любовь', 'вера', 'надежда', 'роза', 'мороз', 'мир', 'слава', 'земля', 'лев', 'орёл', 'рада', 'марка', 'грация', 'майя', 'лилия', 'стрелка', 'весна', 'зима', 'осень', 'лето', 'океан', 'север', 'юг', 'восток', 'запад', 'волк', 'заяц', 'медведь', 'голубь', 'соловей', 'король', 'мельник', 'кузнец', 'гончар', 'рыбак', 'ткач', 'боец', 'воробей', 'гусь', 'баран', 'козёл', 'коваль', 'бондарь', 'пономарь', 'шеф', 'барон', 'граф', 'князь', 'царь', 'мастер', 'город', 'центр', 'область'}

NAMES_LIST = """
Алекса'ндр=Alexander
Серге'й=Sergei
Ива'н=Ivan
Мари'я=Maria
А'нна=Anna
Михаи'л=Mikhail
Дми'трий=Dmitry
Алексе'й=Alexei
Никола'й=Nikolai
Андре'й=Andrei
И'горь=Igor
Влади'мир=Vladimir
Ю'рий=Yuri
Анто'н=Anton
Макси'м=Maxim
Рома'н=Roman
Дени'с=Denis
Оле'г=Oleg
Ники'та=Nikita
Са'ша=Sasha (Alexander or Alexandra)
Ма'ша=Masha (Maria)
Ка'тя=Katya (Yekaterina)
Ле'на=Lena (Yelena)
Та'ня=Tanya (Tatyana)
Ната'ша=Natasha (Natalya)
Све'та=Sveta (Svetlana)
И'ра=Ira (Irina)
О'льга=Olga
Ири'на=Irina
Еле'на=Yelena
Татья'на=Tatyana
Ната'лья=Natalya
Екатери'на=Yekaterina
Мари'на=Marina
Светла'на=Svetlana
Ве'ра=Vera
Ми'ша=Misha (Mikhail)
Ди'ма=Dima (Dmitry)
Ко'ля=Kolya (Nikolai)
Пе'тя=Petya (Pyotr)
Ю'ля=Yulya (Yulia)
Со'ня=Sonya (Sofia)
Да'ша=Dasha (Darya)
Серёжа=Seryozha (Sergei)
"""
EXTRA_NOUNS.update({
 'соцсеть': ("соцсе'ть|соцсе'ти|соцсе'ти|соцсе'ть|соцсе'тью|соцсе'ти|соцсе'ти|соцсете'й|соцсетя'м|соцсе'ти|соцсетя'ми|соцсетя'х", 'f', 'social network, social media'),
 'кофемашина': _reg("кофемаши'н", 'f', 'coffee machine', 'f'),
 'многоэтажка': ("многоэта'жка|многоэта'жки|многоэта'жке|многоэта'жку|многоэта'жкой|многоэта'жке|многоэта'жки|многоэта'жек|многоэта'жкам|многоэта'жки|многоэта'жками|многоэта'жках", 'f', 'tower block, high-rise'),
 'коворкинг': _reg("ково'ркинг", 'mk', 'co-working space', 'm'),
 'интернет-магазин': _reg("интернет-магази'н", 'm', 'online shop', 'm'),
 'пост': None,
})
del EXTRA_NOUNS['пост']
KEEP_NAMES |= {'соцсеть', 'кофемашина', 'многоэтажка', 'коворкинг', 'интернет-магазин', 'щас', 'ща', 'чё', 'двое', 'трое'}

EXTRA_NOUNS.update({
 'видеоигра': ("видеоигра'|видеоигры'|видеоигре'|видеоигру'|видеоигро'й|видеоигре'|видеои'гры|видеои'гр|видеои'грам|видеои'гры|видеои'грами|видеои'грах", 'f', 'video game'),
 'чарт': _reg("чарт", 'm', 'chart (music)', 'm'),
})
KEEP_NAMES |= {'видеоигра', 'чарт'}

EXTRA_SKI = {"васи'льевск": "Vasilyevsky (island in Petersburg)", "не'вск": "Nevsky (avenue in Petersburg)", "балти'йск": "Baltic"}
# colloquial small words
FIX.update({('x', 'прям'): 'really, just (colloquial for прямо)', ('x', 'эх'): 'oh well, ah (regret)'})
