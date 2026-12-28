<!-- frame: programmer -->
<!-- who: a model maker for films, who has built lighthouses and doll houses -->
<!-- persona: model-maker -->
<!-- chapter: ladder -->
<!-- why: The tower of Thirty Doors should have thirty doors that are open. Today they are flat orange discs. -->
# Thirty doors that are open

**Who you are.** You build models for films. Lighthouses, doll houses, a whole street that fits on a table. You know that nobody looks at the walls of a lit house. They look into the windows, and there has to be something inside. No two doors of yours are alike.

**What is there.** `wonders.doors` in `lib/wonders.js` is a tower in the shape of a shell: "A shell stands on its mouth where the sea has gone. Every turn of it is a street." `luma/cast.js` puts it at 3344 meters, 15 to the left. See `tmp/brief/today.jpg`. Its thirty doors are flat discs that glow. The sentence of this place is *All of them are open*, and nobody can see that.

**What I want.** A tower of our own for the walk, in a new file `luma/doors.js`, and `cast.js` uses it in place of the one from the library. `lib/wonders.js` stays as it is, because a book uses it. The shell keeps its shape and its size.

1. **At first sight, from forty meters, one sees that the doors are open.** The light comes from *inside*. There is a round opening with a frame, and warm light in its depth. The leaf of the door stands open beside it, each at another angle.
2. **Light falls out of them.** Below each door, there is a warm patch on the shell. From far away it is a string of thirty lights that winds up into the sky, and gets smaller.
3. **Every turn is a street.** A narrow ledge winds up with the shell and leads past all of the doors, with a rail or a rope. The first door stands on the ground, and one could walk in.
4. **No two are alike.** The frames, the leaves, what hangs beside a door, how bright it is. Two or three have something in them: a chair, a plant, a curtain that moves a little.
5. **Somebody lives there.** Behind one of the doors, one sees somebody. In another one, somebody sits in the opening and lets the legs hang out. (`kit.neighbor` is one of those who live here.)
6. **It is night.** The shell itself is dark on the side away from the moon. Only the doors are bright.

**What is difficult about it:**
- The shell is a tube along a curve, `onShell(u, out)`. A door has to sit on its surface and look outward, although the tower leans.
- Thirty lights are more than the engine can turn into real lamps. The patches on the shell have to be painted or modelled.
- It is seen from 140 meters and from three. Far away it should cost little.
- `Math.random()` is forbidden. Use the `rng` that every part gets.

**How I will judge it.** By pictures at `3230:-4:2`, `3280:-8:4`, `3310:-18:8`, `3322:-30:4`, `3334:-55:8:-3` and `3336:-90:6:-6`, and by one from three meters in front of the first door. Then I look at five other places with `same.sh`.

**What you decide yourself:** how the doors look, how the street winds, who lives there, and what they have hung up outside.
