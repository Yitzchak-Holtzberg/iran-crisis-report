"""Analysts' pronouns are not stated in what we read, so the page does not guess them."""
import json, re, sys
P = 'site/content/think-tanks.json'
SUBS = [
 ("On April 1 he called", "On April 1 they called"), ("in September she put", "in September they put"), ("in October she said a deal", "in October they said a deal"),
 ("though he shows no sign", "though they show no sign"), ("and puts his hope in small", "and puts their hope in small"), ("in April she said the war", "in April they said the war"),
 ("is the exception: he thinks", "is the exception: they think"), ("yet he wants more help", "yet they want more help"), ("in July he rated", "in July they rated"), ("In March he set hard tests", "In March they set hard tests"),
 ("In May and June he argued", "In May and June they argued"), ("In December he calls", "In December they call"), ("In the autumn he argued", "In the autumn they argued"), ("By November he thought", "By November they thought"),
 ("in December he offered", "in December they offered"), ("In July she wrote", "In July they wrote"), ("By October she saw", "By October they saw"), ("in December she wrote", "in December they wrote"),
 ("On February 28 she called", "On February 28 they called"), ("and put her hopes in", "and put their hopes in"), ("Her nuclear monitor", "Their nuclear monitor"), ("gas, he notes,", "gas, they note,"),
 ("said he saw no sign of falling", "said they saw no sign of falling"), ("In September she wrote that the naval", "In September they wrote that the naval"), ("within three weeks he was right", "within three weeks they were right"),
 ("He proposes a double deal", "They propose a double deal"), ("by his reading", "by their reading"), ("All three paths she sees", "All three paths they see"), ("She gives no estimate", "They give no estimate"),
 ("He shows no source", "They show no source"), ("He does not claim", "They do not claim"), ("not as strong as he claims", "not as strong as they claim"), ("This is his own estimate", "This is their own estimate"),
 ("but he is not convinced", "but they are not convinced"), ("He expects a long contest", "They expect a long contest"), ("and she calls that a bad idea", "and they call that a bad idea"), ("She sees no significant", "They see no significant"),
 ("He expects the war to drag", "They expect the war to drag"), ("first week he did not expect", "first week they did not expect"), ("His worry was deterring", "Their worry was deterring"), ("still moving when he wrote", "still moving when they wrote"),
 ("He was right that oil sites", "They were right that oil sites"), ("half of her forecast", "half of their forecast"), ("leans her way", "leans their way"), ("But he pictured a shadow war", "But they pictured a shadow war"),
 ("It was slow, as he said", "It was slow, as they said"), ("came before his paper", "came before their paper"), ("the author herself called", "the author called"), ("Half right. She feared", "Half right. They feared"),
 ("the permanent crisis she described", "the permanent crisis they described"), ("which he was not discussing", "which they were not discussing"), ("He expected some use of force", "They expected some use of force"), ("as Cohen himself then wrote", "as Cohen then wrote"),
 ("as she warned", "as they warned"), ("He graded himself in September", "They graded their own forecast in September"), ("The Kharg seizure he urged", "The Kharg seizure they urged"), ("the direction is as he said", "the direction is as they said"),
 ("shock her comparison", "shock their comparison"), ("The deal she assumed", "The deal they assumed"), ("the condition he named", "the condition they named"), ("on June 18, as he expected", "on June 18, as they expected"),
 ("He hedged with", "They hedged with"), ("eighteen days after he wrote", "eighteen days after they wrote"), ("In December his own colleague", "In December their own colleague"), ("ended within his window", "ended within their window"),
 ("he had said a limited strike", "they had said a limited strike"), ("in August she reported", "in August they reported"), ("projection she cited", "projection they cited"), ("Vaez himself had moved", "Vaez had moved"),
 ("In August she added", "In August they added"), ("though he warns that Iran", "though they warn that Iran"), ("danger in his view", "danger in their view"), ("Her colleague Bonnie", "Their colleague Bonnie"),
 ("He adds that the defense", "They add that the defense"), ("in September he said a serious", "in September they said a serious"), ("though he allows it", "though they allow it"),
]
s = open(P).read(); miss = []
for a, b in SUBS:
    if a in s: s = s.replace(a, b)
    elif b not in s: miss.append(a)
json.loads(s); open(P, 'w').write(s)
if miss: print('not found:', *miss, sep='\n  ')
