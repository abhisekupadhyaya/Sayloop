// Each lesson pairs a recording line with a new sentence, a choice and a live reply.
// The vertical bars mark movable chunks. An asterisk marks the best contextual fit.
const units = [
  ["First exchanges", "Start small. Order, introduce yourself and make a plan."],
  ["Find your sound", "Experiment with vowels, linking and different ways to pronounce R."],
  ["Out and about", "Handle everyday requests without sounding stiff."],
  ["Around friends", "Tell a story, tease gently and show you’re listening."],
  ["At work", "Speak up, ask for clarity and disagree with care."],
  ["Think on your feet", "Handle awkward moments and improvise under pressure."]
];

function lesson(id, title, intro, line, focus, tip, task, chunks, frame, scene, answers, prompt, sample, goal, hints = {}) {
  return {id, title, intro, line, focus, tip, task, chunks: chunks.split("|"), frame, scene,
    answers: answers.map(([text, why]) => ({text: text.replace(/^\*/, ""), why, best: text.startsWith("*")})),
    prompt, sample, goal, hints};
}

const course = [
  lesson("coffee", "The coffee run", "Link words together and order your go-to drink with an easy, friendly rhythm.",
    "Can I get an iced coffee to go?", "get an iced", "Slide the end of “get” into “an,” then carry the N into “iced.” Keep “can I” light. Give ICED and GO the two big beats.",
    "Ask for a small coffee, then say how you want it.", "Can I get|a small coffee|with oat milk|to go?", "Can I get + item + extras + to go? Start with the order so the person taking it can follow along.",
    "The barista asks, “Anything else?” There’s a line behind you.", [
      ["No.", "Clear, but the abrupt stop can sound impatient."],
      ["*That’s it, thanks!", "A short close and a warm thanks fit a busy counter."],
      ["I have concluded my order.", "That’s much more formal than a quick exchange needs."]],
    "We’re out of oat milk. Is regular okay?", "Yeah, regular’s fine. Thanks for checking.", "Answer first, then add a warm close."),
  lesson("hello", "Nice to meet you", "Keep an introduction moving with a light contraction and a question.",
    "I’m Sam. How do you know Alex?", "How do you", "Give your name a full beat and pause. Let “how do you” run together softly. Land on KNOW and ALex.",
    "Introduce yourself and ask for a name.", "Hey,|I’m Sam.|What’s|your name?", "A greeting buys a beat. Give your own name before you ask for theirs.",
    "Someone at a friend’s house says, “Hey, I’m Jo.” You want to keep talking.", [
      ["*Hey, Jo. I’m Sam. How do you know Lee?", "Using their name once and asking about a mutual friend gives them an easy opening."],
      ["What do you do for a living?", "A job question can feel like an interview as your very first response."],
      ["Nice.", "There’s very little here for Jo to pick up."]],
    "I know Lee from college. How about you?", "We work together. Were you two roommates?", "Offer one detail and ask a related question."),
  lesson("time", "Running a little late", "Practice a quick T sound and send a clear update.",
    "I’ll get there a little after eight.", "little", "For the T in “little,” tap the ridge behind your upper teeth once with your tongue. Release into the L. Say LITtle, AFter, EIGHT.",
    "Give a heads-up, then a new arrival time.", "Just a heads-up,|I’ll be there|around|eight fifteen.", "A short heads-up prepares the listener. “Around” leaves a little wiggle room.",
    "You’re ten minutes late to meet a friend. They’re already there.", [
      ["I’m coming.", "They still don’t know how long they’ll be waiting."],
      ["Traffic’s the worst.", "This gives a reason but leaves out the update."],
      ["*Sorry, I’m ten minutes out. Grab us a table?", "You own the delay and give them something useful to do."]],
    "Should I wait outside or head in?", "Go ahead and head in. I’ll be there in five.", "Give a clear answer and a time estimate.", {"little":"ˈlɪɾəl"}),
  lesson("plans", "Make a plan", "Use a relaxed invitation and land on a real time and place.",
    "You wanna grab a bite after work?", "grab a bite", "Brush the B in “grab” straight into a short “uh.” Stretch BITE. Try a small pitch lift at the end to leave space for an answer.",
    "Offer a specific plan for Friday.", "How about|we grab|some lunch|on Friday?", "How about + subject + action? An easy way to float an idea among equals.",
    "A friend says, “We should hang out soon.” You want to make it happen.", [
      ["*I’m free Saturday. Wanna go for a walk?", "A day and a low-pressure idea make this easy to answer."],
      ["Absolutely, sometime.", "Friendly, though you still need another round to make a plan."],
      ["Keep Saturday open for me.", "That assumes they’re available."]],
    "Saturday’s tough. Could we do Sunday instead?", "Yeah, Sunday works. How’s eleven?", "Accept or counter, then offer a specific time."),

  lesson("far", "Let the vowel breathe", "Try a lighter R before a consonant, then compare it with a full R.",
    "It’s not that far from here.", "far from", "Try “far” with a long open ah. Keep the tongue low as you move into F. Then say it with your usual R. Both work. Pick the one that feels clear.",
    "Reassure someone about the distance.", "It’s only|a short walk|from|the station.", "It’s only + distance or time. This frames the trip as manageable.",
    "A visitor is worried the walk might be long. You know it takes seven minutes.", [
      ["You’ll be fine.", "It may sound like you’re brushing off their concern."],
      ["*It’s about seven minutes, all flat.", "A concrete estimate and a useful detail let them decide."],
      ["It’s near.", "Near can mean different things to different people."]],
    "How far is the store from here?", "About two blocks. It’s just past the light.", "Hold the open vowel before a consonant and finish with a landmark.", {"far":"fɑː"}),
  lesson("near", "Bridge the gap", "Contrast a soft ending with an R that links into the next vowel.",
    "The door is open, but the door sticks.", "door is", "Connect “door‿is” with a light R. For “door sticks,” try keeping the rounded vowel right up to S. Notice how the next sound changes the transition.",
    "Tell a guest where to leave a bag.", "You can leave|your bag|over there|by the door.", "You can + action gives permission without sounding like an order.",
    "A guest hesitates at the open door with their hands full.", [
      ["The entrance is functional.", "Accurate, but it misses the social cue."],
      ["Close it behind you.", "It’s hard for them to do that right now."],
      ["*Come on in. I’ve got the door.", "Welcome them and make the offer concrete."]],
    "Is there a spot for my coat?", "Sure is. There’s a hook right by the door.", "Join the R to the vowel in “sure is,” then let the final vowel in “door” settle.", {"door is":"dɔɹ ɪz", "door sticks":"dɔː stɪks"}),
  lesson("shop", "Round it out", "Try one rounded vowel in two different spellings.",
    "I thought the shop was closed.", "thought the shop", "Try THOUGHT and SHOP with the same open, lightly rounded vowel. Keep it steady instead of sliding toward “oh.” Compare with your usual vowels.",
    "Explain why you didn’t stop.", "I didn’t stop|because|I thought|they were closed.", "Action + because + what you believed. The past tense makes room for new information.",
    "A friend says, “Actually, they’re open till nine.”", [
      ["They should post that.", "That can sound defensive when they’re just helping."],
      ["*Oh, good to know. Let’s go now.", "Acknowledge the update and move the plan along."],
      ["You’re mistaken.", "Too blunt unless you need to challenge an important fact."]],
    "What did you get at the shop?", "I bought a hot sandwich and some chips.", "Give “bought” and “hot” a similar vowel. Keep the little words light.", {"thought":"θɔt","shop":"ʃɔp"}),
  lesson("half", "Try a longer A", "Compare two ways of shaping the vowel in a small group of words.",
    "Can we split it in half?", "half", "Start with the vowel in “hat.” Then try a longer, more open ah before the F in “half.” Use this color sparingly. Try it in “ask” and keep your usual vowel in “cat.”",
    "Suggest sharing and offer to pay.", "Let’s split|the sandwich.|I’ll cover|the drinks.", "Let’s + shared action. Follow it with what you’ll take care of.",
    "A friend says they’re only a little hungry. You’d like to share.", [
      ["*Want half of mine?", "An easy offer that still lets them say no."],
      ["You can’t finish a whole one.", "That sounds like a judgment about their appetite."],
      ["I’ll order for you.", "You haven’t asked what they want yet."]],
    "Do you want the whole thing or just a piece?", "Half is great. Want the other half?", "Compare the two vowels and choose one for the whole reply.", {"half":"hɑːf"}),

  lesson("directions", "Get your bearings", "Use clear beats to give directions someone can remember.",
    "Go past the light and take a right.", "light and take", "Tap the beats on LIGHT and RIGHT. Shrink “and” to a soft n sound. Allow a tiny pause before the second instruction.",
    "Give two instructions in order.", "Head straight|for two blocks,|then turn left|at the light.", "Action + distance, then action + landmark. Keep each part short.",
    "A stranger asks where the library is. You’re pretty sure, but you haven’t been in years.", [
      ["Go left. Definitely.", "This sounds more certain than you are."],
      ["*I think it’s two blocks up, on the left.", "“I think” marks uncertainty while still helping."],
      ["I don’t go there.", "That leaves out what you do remember."]],
    "Sorry, was that a left before the light?", "Right after the light. You’ll see a sign.", "Stress the correction and add one visual cue."),
  lesson("checkout", "At the checkout", "Keep small words short and handle a quick follow-up.",
    "Could I get a bag for that?", "bag for that", "Let “for” shrink between BAG and THAT. Try a very short “fuh” before the TH. Don’t rush the last word.",
    "Ask to pay by card.", "Is it|okay|if I pay|by card?", "Is it okay if I + action? This checks a rule politely.",
    "The cashier asks whether you’d like a receipt. You don’t need it.", [
      ["*I’m all set, thanks.", "A relaxed way to decline a small offer."],
      ["Why would I need that?", "It may sound like criticism of a routine question."],
      ["I’m all in.", "That signals enthusiasm about joining something."]],
    "Do you need another bag?", "No, I’m good. Thanks, though.", "Decline with a short phrase and soften the end.", {"for":"fə"}),
  lesson("repair", "Something’s off", "Explain a small problem and ask for a fix.",
    "I ordered it hot, but this one’s iced.", "hot, but", "Contrast HOT with ICED. Let your pitch fall on HOT, pause, then come back up on ICED. Keep “but this one’s” light.",
    "Ask for a replacement after explaining the problem.", "This one’s cold.|Could I get|a fresh one|please?", "Name the problem, then make a specific request. That gives the other person a next step.",
    "Your food comes out wrong during a busy lunch rush.", [
      ["You messed this up.", "This puts the person on the defensive."],
      ["Never mind.", "It closes the conversation before you get a fix."],
      ["*Hey, I think this might be someone else’s.", "A gentle opening lets both of you check the order."]],
    "Sorry about that. What did you have?", "The chicken sandwich, no onions. Thanks.", "Stress the item and the one detail that matters."),
  lesson("phone", "Catch that again", "Ask someone to repeat one detail over a noisy line.",
    "Sorry, did you say fifteen or fifty?", "fifteen or fifty", "Put the strongest beat at the end of fifTEEN and the start of FIFty. Hold the N in fifteen long enough to hear it.",
    "Ask for the final digits again.", "Could you|run that|last part|by me again?", "Could you run + detail + by me again? A friendly way to request a repeat.",
    "A caller gives you a long number. You missed just the final two digits.", [
      ["*Sorry, what were the last two?", "A narrow question saves both of you time."],
      ["Say all that again.", "They’d need to repeat information you already have."],
      ["Got it.", "They’ll assume the whole number came through."]],
    "That was five zero. Did you get it?", "Five zero, right? Thanks, got it.", "Read the digits back separately and confirm."),

  lesson("news", "React to good news", "Let a little pitch movement show genuine interest.",
    "No way! How’d it go?", "No way", "Lift your pitch on WAY and leave a short gap. Bring the pitch back down for the question so it sounds curious.",
    "Celebrate first and ask about the details.", "That’s great!|When do|you|start?", "Reaction + follow-up question keeps the focus on their news.",
    "A friend got a job they’ve been hoping for.", [
      ["What’s the salary?", "That detail may be too personal to lead with."],
      ["*You got it! I knew you would.", "A shared moment of excitement works here."],
      ["Let me tell you about my job.", "It shifts attention away from their news."]],
    "They offered me the place! I move next month.", "That’s huge! When can I come see it?", "Match their energy and ask one relevant question."),
  lesson("story", "Tell a quick story", "Set the scene, pause for effect and land the surprise.",
    "So I get home, and guess who’s there?", "guess who’s there", "Start low and quick. Pause after HOME. Stretch WHO’S a little and hang on the last word to invite a guess.",
    "Put the surprise at the end.", "I open|the door,|and there’s|my old roommate!", "A present-tense action can bring a past moment to life. Save the new information for the end.",
    "Everyone’s about to leave. You have a funny story to share.", [
      ["It all began six years ago.", "This promises a long setup."],
      ["Nobody move.", "That puts pressure on people who need to go."],
      ["*Okay, quick one before you go.", "You acknowledge their time and set an expectation."]],
    "Wait, who was at the door?", "My brother! He’d flown in to surprise me.", "Lead with the reveal and follow with one detail."),
  lesson("tease", "Keep it playful", "Use understatement to joke without putting someone down.",
    "Well, that went a little better than planned.", "little better", "Try a quick tongue tap in both “little” and “better.” Stretch WELL slightly and smile as you land on BETter.",
    "Make a light joke about your own mistake.", "Well,|that wasn’t|my finest|moment.", "Well + mild understatement. A self-directed joke gives others permission to laugh with you.",
    "You and a close friend get soaked on a walk you suggested. They’re laughing.", [
      ["*Great day for a walk, huh?", "Shared irony works when you’re both already laughing."],
      ["You look terrible.", "The joke is at their expense."],
      ["I accept no responsibility.", "This risks sounding defensive when they’re wet."]],
    "How’s that shortcut of yours working out?", "Only added twenty minutes. Pretty good, right?", "Keep the joke on yourself and let your tone do the work.", {"better":"ˈbɛɾɚ"}),
  lesson("listen", "Give them the floor", "Use a low, steady reply when someone needs to vent.",
    "That sounds rough. What happened?", "sounds rough", "Keep SOUNDS and ROUGH low and slow. Let a breath pass before you ask the question. Leave room after it.",
    "Acknowledge a tough day and offer to listen.", "I’m sorry|that happened.|Wanna talk|about it?", "Name the difficulty before you offer a next step. They can decide how much to share.",
    "A friend starts describing a frustrating day at work.", [
      ["Just quit.", "Advice arrives before you know what they need."],
      ["*Ugh, that’s a lot. Want to vent?", "You acknowledge the feeling and offer space."],
      ["My day was worse.", "This turns a hard day into a competition."]],
    "I’m honestly too tired to talk about it.", "I get it. I’m around if you need me.", "Respect the boundary and keep the offer open."),

  lesson("update", "Give a clear update", "Make a short work update easy to follow.",
    "The draft’s done. I’ll send it over by four.", "send it over", "Let the D meet the vowel in “it,” then tap the T into “over.” Give DONE and FOUR their own strong beats.",
    "Lead with status and follow with a deadline.", "We’re on track.|I’ll have|the numbers|by noon.", "Status + next action + time. Give each thought its own breath.",
    "Your lead asks for a quick status check before another meeting.", [
      ["It’s been a journey.", "There’s no status or timing here."],
      ["Let’s go back to the first meeting.", "They’re looking for the current situation."],
      ["*Testing’s done. We’re ready for review.", "Short, clear and actionable."]],
    "Can I see a draft today?", "Yes. I’ll send you the first pass by three.", "Answer directly and give a realistic time."),
  lesson("clarify", "Pin down the ask", "Use contrastive stress to check what someone means.",
    "Do you need the slides or the full report?", "slides or the full report", "Lift your pitch on SLIDES and fall on REPORT. Keep “or the” close together and light.",
    "Check your understanding of the deadline.", "Just to check,|you need this|by Friday|morning?", "Just to check + your reading of the request. A small final rise invites correction.",
    "A teammate says, “Send me the latest.” Two versions exist.", [
      ["*The short one or the full version?", "Offering two options makes it easy to clarify."],
      ["Be specific.", "It places the blame on your teammate."],
      ["Sure, sending now.", "You risk sending the wrong file."]],
    "I meant the full version. Could you send it soon?", "Sure. Would the next half hour work?", "Convert a vague deadline into a specific offer."),
  lesson("pushback", "Push back gently", "Use a pause to make room for a different point of view.",
    "I see the appeal. My concern is the timing.", "concern is", "Pause after APPEAL. Keep “my” soft, give CONCERN some weight and land on TIMing without speeding up.",
    "Acknowledge the goal, then suggest a change.", "I like|the idea.|Could we|start smaller?", "Recognize something you genuinely like, then offer a practical adjustment.",
    "A colleague proposes a deadline you think the team can’t meet.", [
      ["That’ll never work.", "It rules the idea out without explaining why."],
      ["*Could we move it to Monday so we can test it?", "A specific change plus a reason makes this negotiable."],
      ["Whatever you say.", "This hides your concern and may sound resentful."]],
    "What would make Friday doable?", "We could send a draft Friday and finish Monday.", "Separate what’s possible now from what needs more time."),
  lesson("interrupt", "Find an opening", "Join a fast discussion without taking over.",
    "Can I jump in for a second?", "for a second", "Say “for‿a” in one smooth motion, with the R linking the vowels. Keep the biggest beat on JUMP. Leave a little lift at the end.",
    "Ask to add one point before the topic changes.", "Before we|move on,|can I add|one thing?", "A time cue + a small request signals that you’ll be brief.",
    "A meeting is moving on and you have one detail that changes the plan.", [
      ["*Quick note before we switch topics.", "It names the transition and promises a short contribution."],
      ["Actually, you’re all wrong.", "People may focus on the accusation instead of your detail."],
      ["I have lots of thoughts.", "That can sound like a long detour."]],
    "Go ahead. What did we miss?", "The room’s booked at two. Could we start at one?", "State the missing detail and offer a fix.", {"for a":"fəɹ ə"}),

  lesson("decline", "A kind, firm no", "Decline an invitation clearly without overexplaining.",
    "I can’t make it tonight, but thanks for asking.", "can’t make it", "Give CAN’T a strong vowel and a brief stop before M. Link “make‿it.” Ease your pitch down on THANKS.",
    "Decline this week and suggest another day.", "I’m tied up|this week.|How about|next Tuesday?", "A brief reason is enough. Offer another time if you want to reschedule.",
    "Someone invites you to a weekly group you have no interest in joining.", [
      ["Maybe every other week.", "That sounds like you want to join."],
      ["*Thanks for thinking of me. I’ll pass.", "Warm and clear, without leaving a false opening."],
      ["Keep asking me.", "They’ll probably keep inviting you."]],
    "Are you sure? We could change the time.", "That’s kind of you, but I’m going to sit this one out.", "Acknowledge the offer and keep the answer clear."),
  lesson("apology", "Own the mix-up", "Repair a misunderstanding with a direct apology.",
    "That’s on me. I read the time wrong.", "That’s on me", "Link “that’s‿on” and drop to a steady low ME. Pause before the explanation. Keep WRONG clear.",
    "Own the mistake and offer a repair.", "I missed|your message.|I’ll call|them now.", "I + action + concrete fix. Keep the explanation shorter than the repair.",
    "You forgot to reserve a table for a group dinner.", [
      ["Reservations are tricky.", "It avoids taking responsibility."],
      ["Who was supposed to do that?", "You already know you volunteered."],
      ["*My mistake. I’ll check the place next door.", "It owns the problem and starts solving it."]],
    "We’ve been waiting for twenty minutes.", "I’m sorry I kept you waiting. Dinner’s on me.", "Recognize the inconvenience and offer a repair you can deliver."),
  lesson("bargain", "Meet halfway", "Offer a trade and leave space for a counteroffer.",
    "If you cover the first hour, I can stay late.", "first hour", "Let the T roll into the vowel at the start of “hour.” Hold FIRST, pause after HOUR, then bring the pitch down on LATE.",
    "Ask for help and offer something in return.", "If you|take Friday,|I can cover|Saturday.", "If + their part, I can + your part. Give each part similar weight.",
    "A coworker wants you to cover a full shift, but you’re only free till noon.", [
      ["*I can do the morning. Would that help?", "It sets a clear limit and checks whether the smaller offer is useful."],
      ["I guess I can do it.", "That sounds like a commitment to the full shift."],
      ["You owe me.", "It starts a negotiation with a demand."]],
    "Could you stay until one instead?", "Noon’s my limit, but I can come in an hour early.", "State a boundary and improvise a useful alternative."),
  lesson("improv", "Take the lead", "Pull rhythm, clear phrasing and social cues together in a surprise change of plans.",
    "Here’s a thought. Why don’t we take it outside?", "take it outside", "Join “take‿it‿outside” in one breath. Lift on THOUGHT, give a small pause, then put the strongest beat on SIDE.",
    "Explain the change, then invite a decision.", "The place is packed.|Should we|try the spot|across the street?", "Observation + shared question. A specific suggestion turns a problem into a choice.",
    "Your group can’t agree where to eat. One person has to leave in forty minutes.", [
      ["Let’s debate every option.", "The group has a time limit."],
      ["*How about the deli? It’s quick and close.", "One concrete choice and two reasons fit the situation."],
      ["You’re all too picky.", "That adds tension without moving the decision forward."]],
    "The deli’s closed, it’s raining, and we’ve got half an hour. Now what?", "Let’s grab soup next door. We can eat here and still make the train. Sound good?", "Improvise a plan, give one reason and check that everyone’s in.")
];

course.forEach((entry, index) => { entry.unit = Math.floor(index / 4); entry.index = index; });
if (typeof module !== "undefined") module.exports = {course, units};
