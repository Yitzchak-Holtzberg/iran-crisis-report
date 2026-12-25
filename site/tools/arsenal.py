"""Writes site/content/arsenal.json: captions here, sources and sizes from the platform desk's file."""
import json, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); D = json.load(open(os.path.join(R, 'research/2026-12-24/domains/platforms.json')))
F = {f['id']: f for f in D['facts']}
# slug, fact number, name, what it is, what it did in this war, how sure we are, [label, number] pairs beyond length and width
C, S, U = 'confirmed', 'one side says', 'not confirmed'
G = [
 ('us', 'United States', [
  ('nimitz', 1, 'Nimitz-class carrier', 'A floating airfield with a crew of about 5,000.', 'USS Abraham Lincoln was there when the war began. On December 21, USS George H.W. Bush and USS Theodore Roosevelt were in the Arabian Sea.', C),
  ('b2', 12, 'B-2 Spirit', 'Stealth bomber, shaped like one huge wing.', 'Four hit Iran’s hardened missile sites with 2,000-pound bombs on the first night.', C),
  ('f35a', 6, 'F-35A Lightning II', 'Stealth fighter that also bombs.', 'About 30 were in the region when the war began. Iranian ground fire damaged one over Iran on March 19.', C),
  ('f15e', 9, 'F-15E Strike Eagle', 'Two-seat strike fighter.', 'Friendly fire destroyed three over Kuwait in the first days. A fourth was lost over Iran in early April.', C),
  ('f16c', 10, 'F-16C Fighting Falcon', 'Small single-engine fighter that now covers shipping lanes.', 'One went down near the Strait of Hormuz on December 4 after another U.S. aircraft targeted it by mistake.', C),
  ('fa18e', 8, 'F/A-18E Super Hornet', 'The Navy’s main carrier fighter.', 'On May 6 one stopped the tanker Hasna in the Gulf of Oman by shooting out its rudder.', C),
  ('mq9', 14, 'MQ-9 Reaper', 'Armed surveillance drone, flown from the ground.', 'The aircraft the United States has lost most often: 51 by early December, U.S. officials say.', S),
  ('e3', 16, 'E-3 Sentry', 'Flying radar station.', 'An Iranian strike hit one on the ground at Prince Sultan Air Base, Saudi Arabia, on March 27.', C),
  ('kc135', 17, 'KC-135 Stratotanker', 'Refuels other aircraft in flight.', 'One crashed in Iraq on March 12, killing all six crew. An attack reportedly damaged five more in Saudi Arabia.', C),
  ('ah64e', 19, 'AH-64E Apache', 'Attack helicopter.', 'One was shot down over the Strait of Hormuz on June 8. An uncrewed boat picked up its crew of two.', C),
  ('burke', 3, 'Arleigh Burke-class destroyer', 'Warship with 96 vertical missile cells.', 'Has fired Tomahawks at Iran since day 1. Twelve U.S. destroyers were in the region in early December.', C),
  ('corsair', 20, 'Saronic Corsair', 'Uncrewed 24-foot speedboat.', 'Three struck the naval port at Bandar Abbas in July, the first U.S. combat use of sea drones. Corsairs also picked up the crew of a lost Apache and an F-16 pilot.', C),
  ('tomahawk', 21, 'Tomahawk', 'Cruise missile fired from ships and submarines.', 'U.S. forces have fired more than 1,000 at Iran, about a third of the prewar stock, by CSIS’s count.', S),
  ('gbu57', 22, 'GBU-57 bunker buster', 'A 30,000-pound bomb that only the B-2 carries.', 'The Wall Street Journal reported in April that B-2s dropped it on an underground Guard bunker in Tehran.', S),
  ('patriot', 23, 'Patriot launcher', 'Shoots down missiles close to their target.', 'The main shield for U.S. bases and Gulf states. CSIS estimates about two-thirds of the prewar U.S. interceptor stock has been fired.', S),
  ('thaad', 24, 'THAAD launcher', 'Shoots down missiles high above their target.', 'Satellite images showed a THAAD radar in Jordan hit in the war’s first days.', C)]),
 ('il', 'Israel', [
  ('arrow3', 27, 'Arrow 3 launcher', 'Israel’s highest-reaching interceptor, which hits missiles in space.', 'Used throughout the war. RUSI estimated that most of the stock was spent by late March; Israeli officials dispute that.', S),
  ('irondome', 28, 'Iron Dome launcher', 'Shoots down rockets and drones at short range.', 'Israel sent a battery and troops to the United Arab Emirates early in the war, Axios reported.', S)]),
 ('uk', 'Britain', [
  ('typhoon', 30, 'Eurofighter Typhoon', 'The Royal Air Force’s main fighter.', 'Since October, RAF Typhoons have helped defend Saudi airspace against Houthi missiles and drones.', C)]),
 ('ir', 'Iran', [
  ('shahed136', 31, 'Shahed-136', 'One-way attack drone with a small propeller engine.', 'Iran launched more than 2,000 drones at Gulf states in the first days, most of them from this family.', C),
  ('shahed238', 32, 'Shahed-238', 'The same drone with a jet engine: faster and harder to stop.', 'Human Rights Watch identified one as the drone that hit a hotel forecourt in Dubai on February 28.', C),
  ('kheibar-shekan', 33, 'Kheibar Shekan', 'Solid-fuel ballistic missile that can be fired at short notice.', 'The Revolutionary Guard says it has fired the type at Israel in this war.', S),
  ('fattah', 34, 'Fattah-1', 'The missile Iran calls hypersonic.', 'The Guard says it was used against Israel. We found no independent confirmation.', U),
  ('sejjil', 35, 'Sejjil', 'Two-stage solid-fuel ballistic missile.', 'The Guard says it fired one at Israel for the first time on March 15.', S),
  ('khorramshahr', 36, 'Khorramshahr-4', 'Liquid-fuel ballistic missile with a very heavy warhead.', 'The Guard named the type among those fired at Israel on March 15.', S),
  ('emad', 37, 'Emad', 'Liquid-fuel ballistic missile with a warhead that can steer.', 'The Guard named it among the types fired at Israel on March 15.', S),
  ('qassem-basir', 38, 'Qassem Basir', 'Ballistic missile with a camera in the nose.', 'The Guard says it fired them at U.S. warships on September 5 and 6. U.S. Central Command says every one was stopped.', S),
  ('paveh', 39, 'Paveh', 'Long-range cruise missile that flies low.', 'Israel’s Alma center reported that Hezbollah launched one on March 17.', S),
  ('noor', 40, 'Noor coastal launcher', 'Truck that fires anti-ship cruise missiles from the shore.', 'A U.S. official says Iran has fired anti-ship cruise missiles at tankers in Hormuz since November, without naming the type.', S),
  ('bavar373', 41, 'Bavar-373 launcher', 'Iran’s own long-range air defense.', 'Footage of U.S. Army strikes appears to show an early model being destroyed.', U),
  ('s300', 42, 'S-300 launcher', 'Long-range air defense bought from Russia.', 'Israeli footage appears to show one destroyed. Analysts say it may have been a decoy.', U),
  ('ghadir', 43, 'Ghadir-class submarine', 'Small coastal submarine for shallow water.', 'Iran’s navy said in May that the class was deployed in the Strait of Hormuz. Analysts say U.S. drone boats targeted one at Bandar Abbas in July.', S),
  ('peykaap', 44, 'Peykaap fast boat', 'Small missile boat that attacks in swarms.', 'U.S. helicopters sank six Iranian fast boats near the strait on May 4, Central Command says.', S),
  ('mine-maham3', 46, 'Maham 3 mine', 'Floats below the surface on a cable and senses a passing ship.', 'U.S. officials told CBS News in March that Iran had laid this type in the strait.', S),
  ('mine-maham7', 47, 'Maham 7 mine', 'Lies on the seabed and senses a ship above.', 'The second of two types U.S. officials say Iran laid in the strait.', S)]),
 ('ye', 'Houthis', [
  ('zulfiqar', 48, 'Zulfiqar', 'Long-range ballistic missile, based on an Iranian design.', 'Ballistic missiles have hit Riyadh and other Saudi targets since July. No report we found names the type.', U),
  ('samad3', 49, 'Samad-3', 'Long-range one-way attack drone.', 'Houthi drones have reached Riyadh, including the Faisaliah Tower on December 6. No report we found names the model.', U),
  ('quds', 50, 'Quds', 'Cruise missile built from Iranian parts.', 'A Houthi cruise missile was shot down over Riyadh on December 3 and its debris hurt four people. The type was not named.', U),
  ('toofan-boat', 51, 'Toofan drone boat', 'Remote-controlled boat packed with explosives.', 'Yemen’s government said on August 31 that it destroyed a boat like this in the Red Sea.', S)]),
 ('sea', 'Merchant ships', [
  ('vlcc', 52, 'Supertanker (VLCC)', 'Carries about two million barrels of crude.', 'Kuwait’s Kazimah III was hit and set on fire in the strait on October 1. Its crew was evacuated.', C),
  ('qmax', 54, 'Q-Max gas carrier', 'The largest gas carrier ever built, made for Qatar.', 'The Umm Slal was hit in the strait on December 7.', C),
  ('moss', 57, 'Moss-type gas carrier', 'Holds liquid gas in four giant spheres.', 'One was reported in April as the first loaded gas carrier through the strait since the war began.', S),
  ('capesize', 58, 'Capesize ore carrier', 'Carries ore and coal.', 'The Cape Dao was hit leaving the strait on September 23. One crew member died, and it sank off Oman on October 14.', C)]),
]
def size(slug, v):
    """Published length and width in metres; the third value marks our own estimate."""
    ln = {'mine-maham3': ('Height', v.get('height')), 'mine-maham7': ('Width', v.get('diameter')), 'zulfiqar': ('Length', v.get('zulfiqarLength')), 's300': ('Truck length', v.get('chassisLength'))}.get(slug, ('Length', v.get('length')))
    wd = {'mine-maham3': ('Width', v.get('diameter')), 'mine-maham7': ('Height', v.get('height')), 'zulfiqar': ('Body width', v.get('zulfiqarDiameter')), 'typhoon': ('Wingspan', v.get('wingspan')), 'nimitz': ('Deck width', v.get('deckWidth')), 'tomahawk': ('Wingspan', v.get('wingspan'))}.get(slug)
    if not wd:
        wd = next(((lab, v[k]) for k, lab in (('rotorDiameter', 'Rotor'), ('wingspan', 'Wingspan'), ('beam', 'Width'), ('width', 'Width'), ('diameter', 'Body width')) if v.get(k)), (None, None))
    m = MODELS.get(slug, {}); r = []
    r.append([ln[0], ln[1] if ln[1] else m.get('length'), not ln[1]]); 
    if wd[1]: r.append([wd[0], wd[1], False])
    return r
MODELS = json.load(open(os.path.join(R, 'site/content/models.json')))
out = []
for gid, gname, ms in G:
    items = []
    for slug, n, name, what, did, sure in ms:
        f = F[f'platforms-f{n:02d}']; v = json.loads(f['value']) if isinstance(f['value'], str) else f['value']
        items.append({'slug': slug, 'fact': f['id'], 'name': name, 'what': what, 'did': did, 'sure': sure, 'kind': v['kind'], 'size': size(slug, v), 'sources': [{k: s.get(k) for k in ('publisher', 'title', 'url', 'date')} for s in f['sources']]})
    out.append({'id': gid, 'name': gname, 'items': items})
json.dump(out, open(os.path.join(R, 'site/content/arsenal.json'), 'w'), ensure_ascii=False, indent=1); print(sum(len(g['items']) for g in out), 'machines')
