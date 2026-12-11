# Sample clothing photos

The sample catalog uses nine distinct photos in `site/public/images/preview/`.
Six additional photos were generated with the built-in imagegen tool to match
the original warm, neutral product photography. They depict fictional sample
items, with no retailer or availability claim.

Each new photo used this exact prompt, replacing `{subject}` with its subject below:

> Create one photorealistic studio clothing product photograph for a sample fashion catalog: {subject}. One complete garment only, laid flat and photographed directly overhead, centered and fully visible with generous even margins, filling about 85% of a square image. Warm pale taupe seamless background, soft diffused daylight, a subtle natural shadow, realistic fabric details and gentle folds. Quiet high quality catalog photography matching the warm neutral flat-lay clothing photos in the Keepers website. No person, mannequin, hanger, props, logos, labels with readable writing, text, watermarks, borders, collage, or multiple items. Output a square product photo.

| File | Subject |
| --- | --- |
| `navy-hoodie.jpg` | a deep navy blue pullover cotton hoodie with a roomy hood, front kangaroo pocket, and ribbed cuffs |
| `linen-shirt.jpg` | an ivory linen button-up shirt with a collar, long sleeves, and softly wrinkled natural linen texture |
| `rust-skirt.jpg` | a rust terracotta pleated midi skirt with a neat waistband and clearly defined flowing vertical pleats |
| `tailored-trousers.jpg` | charcoal gray tailored straight-leg trousers with belt loops, slanted front pockets, and pressed creases |
| `burgundy-cardigan.jpg` | a burgundy wool cardigan with a V neck, five understated brown buttons, and a rich knit texture |
| `striped-tee.jpg` | a cream and navy Breton striped cotton T-shirt with short sleeves and a classic crew neck |

Final JPEGs are 768 × 768 pixels. The guide's capture project and the standalone
preview runtime both use this catalog. History and the initially visible map
previews should show distinct garments; the same item intentionally appears
throughout the swipe, shopping, and alert instructions.
