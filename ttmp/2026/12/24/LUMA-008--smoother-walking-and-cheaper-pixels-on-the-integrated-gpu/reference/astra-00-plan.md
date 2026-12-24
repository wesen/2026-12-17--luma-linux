---
Title: Where walking time goes
Ticket: LUMA-008
Status: active
Topics:
    - vr
    - performance
    - webgl
DocType: reference
Intent: long-term
Owners: []
RelatedFiles: []
ExternalSources: []
Summary: 'Four leads for the long world and how to decide which ones to keep.'
LastUpdated: 2026-12-24T10:57:29.497081963-05:00
WhatFor: 'Following the measurements and decisions behind the changes.'
WhenToUse: 'Before changing how pictures are shown, or when a measurement looks odd.'
---

# Where walking time goes

I will start with the long world in Chrome, walking at the same scale and pose in each version. The target is one presentation every 16.67 ms at 60 Hz. I will test these leads in order of likely benefit.

| Question | Why try it | Simplest comparison |
|---|---|---|
| What makes steps run late? | One refresh does the story, all awake places and sometimes a shadow map. A slow part can be hidden in the median. | Separate their costs and measure complete steps, including the slow tail, before changing scheduling. |
| Can walking and drawing spend less time testing plants? | Collision, the sun and the eyes all inspect scenery. The second eye already reuses some work. | Count visits and test cheap rejections before adding any spatial index. |
| Can the renderer send less data per draw? | Each visible group rewrites four arrays. Both eyes need the same plants. | Compare unchanged and moving groups, then check actual uploads and total cost before considering batching. |
| Can pixels outside lamp range skip the whole loop? | The previous loop exit lost time. A single bound outside it leaves all twelve iterations intact. | Compare the existing shader and one enclosing test on the same views, including 860 m. |

I will alternate versions under the shared lock, check the renderer first and distinguish processor time from GPU time. A software renderer cannot establish a gain on Iris Xe. I will keep the library unchanged where possible and check both eyes, displacement, book scenes, types and unit tests.

## Later

- A new renderer or simpler models would need evidence that cheaper work with the same picture cannot meet the goal.
- Head tracking needs a separate run on the glasses. The simulated walk cannot measure its cost.
