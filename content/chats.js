// WhatsApp-style chat sims. them: her message. you: pick the best reply (ok: true), feedback explains each option.
window.CHATS = [
{ id: "c1", title: "Primer mensaje", who: "Daniela", desc: "Your first chat with a new friend", unlock: "u1", steps: [
  { them: ["¡Hola! ¿Qué más? ¿Cómo estás?","Hi! What's up? How are you?"] },
  { you: [
    { es: "¡Hola! Muy bien, gracias. ¿Y tú?", en: "Hi! Very well, thanks. And you?", ok: true, fb: "Perfect. Always bounce the question back with ¿y tú?" },
    { es: "Me llamo hola.", en: "My name is hello.", ok: false, fb: "That means 'my name is hello'." },
    { es: "Buenas noches, adiós.", en: "Good night, goodbye.", ok: false, fb: "That ends the chat before it starts." } ] },
  { them: ["Bien, chévere. ¿De dónde eres?","Good, cool. Where are you from?"] },
  { you: [
    { es: "Soy de Texas, ¿y tú?", en: "I'm from Texas, and you?", ok: true, fb: "Ser + de for origin. Nice." },
    { es: "Estoy de Texas.", en: "(wrong verb) I am from Texas.", ok: false, fb: "Origin uses ser: soy de, not estoy de." },
    { es: "Tengo Texas.", en: "I have Texas.", ok: false, fb: "Tengo means I have." } ] },
  { them: ["Soy de Venezuela, de Maracaibo. ¿Hablas español?","I'm from Venezuela, from Maracaibo. Do you speak Spanish?"] },
  { you: [
    { es: "Un poquito. Estoy aprendiendo.", en: "A little bit. I'm learning.", ok: true, fb: "Honest and friendly. Un poquito = a little bit." },
    { es: "Sí, soy de Maracaibo.", en: "Yes, I'm from Maracaibo.", ok: false, fb: "That says you're from Maracaibo too." },
    { es: "No, gracias.", en: "No, thanks.", ok: false, fb: "Sounds like you're turning down an offer." } ] },
  { them: ["¡Qué fino! Yo te ayudo. Mucho gusto.","Great! I'll help you. Nice to meet you."] },
  { you: [
    { es: "Igualmente, mucho gusto. ¡Gracias!", en: "Likewise, nice to meet you. Thanks!", ok: true, fb: "Igualmente is the perfect answer to mucho gusto." },
    { es: "De nada.", en: "You're welcome.", ok: false, fb: "She didn't thank you, she offered help." },
    { es: "¿Cómo te llamas?", en: "What's your name?", ok: false, fb: "You already know her name is Daniela." } ] }
]},
{ id: "c2", title: "Planear una cita", who: "Valeria", desc: "Ask her out for the weekend", unlock: "u4", steps: [
  { them: ["Epa, ¿qué haces?","Hey, what are you doing?"] },
  { you: [
    { es: "Nada, pensando en ti. ¿Y tú?", en: "Nothing, thinking about you. And you?", ok: true, fb: "Smooth and natural." },
    { es: "Soy nada.", en: "I am nothing.", ok: false, fb: "Soy nada means I am nothing." },
    { es: "Hace calor.", en: "It's hot.", ok: false, fb: "Doesn't answer her question." } ] },
  { them: ["Jajaja, qué lindo. Aquí en la casa, ladillada.","Hahaha, how sweet. Here at home, bored."] },
  { you: [
    { es: "¿Estás libre el sábado? Te invito a cenar.", en: "Are you free Saturday? Let me take you to dinner.", ok: true, fb: "Te invito means you're asking and paying." },
    { es: "¿Eres libre el sábado?", en: "(wrong verb) Are you free Saturday?", ok: false, fb: "Availability uses estar: ¿estás libre?" },
    { es: "Yo también estoy aburrida.", en: "I'm bored too. (feminine)", ok: false, fb: "Aburrida is the feminine form. You'd say aburrido." } ] },
  { them: ["¡Dale! ¿A dónde vamos?","Sure! Where are we going?"] },
  { you: [
    { es: "¿Te gusta la comida venezolana? Hay una arepera buenísima.", en: "Do you like Venezuelan food? There's a great arepa place.", ok: true, fb: "Great pick, she'll appreciate it." },
    { es: "Vamos a la cuenta.", en: "Let's go to the check.", ok: false, fb: "La cuenta is the restaurant bill." },
    { es: "No sé, adiós.", en: "I don't know, bye.", ok: false, fb: "Bad energy for a date invite." } ] },
  { them: ["¡Burda de bien! Me encantan las arepas. ¿A qué hora?","Awesome! I love arepas. What time?"] },
  { you: [
    { es: "¿Te parece a las siete? Te recojo.", en: "How about seven? I'll pick you up.", ok: true, fb: "¿Te parece? softens the suggestion. Te recojo = I'll pick you up." },
    { es: "Es la siete.", en: "(wrong) It's seven.", ok: false, fb: "It would be son las siete, and you're suggesting a time, not telling it." },
    { es: "Tengo siete años.", en: "I'm seven years old.", ok: false, fb: "Tener + años is age." } ] },
  { them: ["Perfecto, nos vemos el sábado. Tqm","Perfect, see you Saturday. Love you lots"] },
  { you: [
    { es: "¡Nos vemos! Yo tb, besos.", en: "See you! Me too, kisses.", ok: true, fb: "Tb = también. Matching her texting style." },
    { es: "¿Qué es tqm?", en: "What is tqm?", ok: false, fb: "Tqm = te quiero mucho. You learned it in Unit 4." },
    { es: "Gracias, de nada.", en: "Thanks, you're welcome.", ok: false, fb: "Mixed signals. Answer the love." } ] }
]},
{ id: "c3", title: "Buenos días", who: "Valeria", desc: "Morning texts and checking in", unlock: "u5", steps: [
  { them: ["Buenos días, mi amor. ¿Cómo amaneciste?","Good morning, my love. How did you wake up?"] },
  { you: [
    { es: "Buenos días, mi reina. Bien, pero con sueño. ¿Y tú?", en: "Good morning, my queen. Good, but sleepy. And you?", ok: true, fb: "Pet name plus an honest answer. Great." },
    { es: "Buenas noches.", en: "Good night.", ok: false, fb: "It's morning." },
    { es: "Amanecí a las seis de la tarde.", en: "I woke up at six in the evening.", ok: false, fb: "Six in the evening, really?" } ] },
  { them: ["Bien, gracias. ¿Ya desayunaste?","Good, thanks. Did you have breakfast yet?"] },
  { you: [
    { es: "Todavía no. Voy a hacer café. ¿Tú ya comiste?", en: "Not yet. I'm going to make coffee. Did you eat already?", ok: true, fb: "Natural, and you asked back." },
    { es: "Sí, mañana.", en: "Yes, tomorrow.", ok: false, fb: "Mañana means tomorrow here." },
    { es: "Desayuno es bonita.", en: "Breakfast is pretty.", ok: false, fb: "Doesn't make sense." } ] },
  { them: ["Sí, una arepa con queso. Hoy tengo mucho trabajo","Yes, an arepa with cheese. I have a lot of work today"] },
  { you: [
    { es: "Ánimo, tú puedes. Escríbeme cuando tengas un ratito.", en: "Hang in there, you can do it. Text me when you have a minute.", ok: true, fb: "Supportive and sweet." },
    { es: "¡Qué bueno!", en: "That's great!", ok: false, fb: "She's stressed. Celebrating sounds off." },
    { es: "Yo no trabajo nunca.", en: "I never work.", ok: false, fb: "Not helpful, and probably not true." } ] },
  { them: ["Gracias, mi vida. Hablamos en la noche. Besos","Thanks, my love. We'll talk tonight. Kisses"] },
  { you: [
    { es: "Dale, que tengas un buen día. Te quiero.", en: "Okay, have a good day. I love you.", ok: true, fb: "Perfect sign-off." },
    { es: "¿Qué noche?", en: "What night?", ok: false, fb: "En la noche = tonight." },
    { es: "Hasta el año próximo.", en: "Until next year.", ok: false, fb: "A bit long." } ] }
]},
{ id: "c4", title: "Está molesta", who: "Valeria", desc: "You forgot to call. Fix it.", unlock: "u9", steps: [
  { them: ["Te estuve esperando anoche. No me llamaste.","I was waiting for you last night. You didn't call me."] },
  { you: [
    { es: "Tienes razón, perdóname. Me quedé dormido.", en: "You're right, forgive me. I fell asleep.", ok: true, fb: "Own it first, explain second." },
    { es: "No es mi problema.", en: "It's not my problem.", ok: false, fb: "That will make it much worse." },
    { es: "Jajaja.", en: "Hahaha.", ok: false, fb: "Laughing when she's upset? Mosca." } ] },
  { them: ["Mmm. Me preocupé mucho, ¿sabes?","Hmm. I got really worried, you know?"] },
  { you: [
    { es: "Lo siento mucho, no fue mi intención preocuparte.", en: "I'm really sorry, I didn't mean to worry you.", ok: true, fb: "No fue mi intención = I didn't mean to." },
    { es: "Tranquila, no es para tanto.", en: "Relax, it's not a big deal.", ok: false, fb: "Telling her it's not a big deal dismisses her." },
    { es: "¿Estás preocupado?", en: "Are you worried? (masculine)", ok: false, fb: "Preocupado is masculine, and she already told you." } ] },
  { them: ["Está bien. Pero la próxima vez avísame.","Okay. But next time let me know."] },
  { you: [
    { es: "Te lo prometo. ¿Hablamos por video esta noche?", en: "I promise. Shall we video chat tonight?", ok: true, fb: "Promise plus a plan. She'll feel heard." },
    { es: "No te prometo nada.", en: "I promise you nothing.", ok: false, fb: "Ouch." },
    { es: "Avísame tú.", en: "You let me know.", ok: false, fb: "Turns it back on her." } ] },
  { them: ["Dale. Te extrañé, bobo","Okay. I missed you, silly"] },
  { you: [
    { es: "Yo también te extrañé, mi amor.", en: "I missed you too, my love.", ok: true, fb: "Bobo is affectionate here. Answer the love." },
    { es: "¿Por qué me dices bobo?", en: "Why are you calling me silly?", ok: false, fb: "It's teasing affection. Let it go." },
    { es: "Igualmente.", en: "Likewise.", ok: false, fb: "Igualmente is for mucho gusto, too formal here." } ] }
]},
{ id: "c5", title: "Su mamá", who: "Sra. Carmen", desc: "Her mom joins the call", unlock: "u6", steps: [
  { them: ["¡Hola, mijo! Por fin te conozco. ¿Cómo está usted?","Hi, son! Finally I meet you. How are you?"] },
  { you: [
    { es: "¡Bendición, señora! Muy bien, gracias. ¿Y usted?", en: "Bless me, ma'am! Very well, thanks. And you?", ok: true, fb: "Bendición will win her heart. Usted shows respect." },
    { es: "¿Qué más, chama?", en: "What's up, girl?", ok: false, fb: "Way too casual for her mom." },
    { es: "Hola, ¿y tú?", en: "Hi, and you?", ok: false, fb: "Use usted with her mom, not tú." } ] },
  { them: ["¡Dios te bendiga, mijo! Ay, qué educado. ¿Te gusta la comida venezolana?","God bless you, son! Oh, how polite. Do you like Venezuelan food?"] },
  { you: [
    { es: "¡Me encanta! Las arepas y los tequeños son mis favoritos.", en: "I love it! Arepas and tequeños are my favorites.", ok: true, fb: "Specific dishes show real interest." },
    { es: "No, gracias.", en: "No, thanks.", ok: false, fb: "Never say no to a Venezuelan mom's food." },
    { es: "Me gusta la comida mexicana.", en: "I like Mexican food.", ok: false, fb: "Wrong country." } ] },
  { them: ["¡Qué bueno! Cuando vengas te hago unas hallacas. ¿Tú cuidas a mi hija?","Great! When you come I'll make you hallacas. Do you take care of my daughter?"] },
  { you: [
    { es: "Sí, señora. La quiero mucho y la cuido siempre.", en: "Yes, ma'am. I love her very much and always take care of her.", ok: true, fb: "Exactly what a mom wants to hear." },
    { es: "Más o menos.", en: "So-so.", ok: false, fb: "Bad answer." },
    { es: "¿Qué es hija?", en: "What is hija?", ok: false, fb: "Hija = daughter. Unit 6." } ] },
  { them: ["Ay, qué lindo. Bueno, mijo, los dejo. ¡Cuídense!","Aw, how sweet. Well, son, I'll leave you two. Take care!"] },
  { you: [
    { es: "Gracias, señora Carmen. Un placer. ¡Cuídese mucho!", en: "Thank you, Mrs. Carmen. A pleasure. Take good care!", ok: true, fb: "Cuídese is the usted form. Nailed it." },
    { es: "Chao, pana.", en: "Bye, buddy.", ok: false, fb: "Don't call her mom pana." },
    { es: "Adiós, mi amor.", en: "Goodbye, my love.", ok: false, fb: "Save mi amor for her daughter." } ] }
]}
];
