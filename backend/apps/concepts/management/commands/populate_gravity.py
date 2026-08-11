"""Populate the Quantum Gravity branch with full content: overviews, history,
structured formulas (symbols + derivation steps), prerequisite links, and a
simulation key for Hawking radiation.

Idempotent — re-running updates rows in place. Run after `seed_concepts`.
"""

from django.core.management.base import BaseCommand
from django.db import transaction

from ._content import run

TOPICS = [
    {
        "slug": "quantum_gravity_intro",
        "prerequisites": ["quantum_vacuum", "uncertainty"],
        "overview": [
            "Quantum gravity is the unfinished search for a theory that unites quantum mechanics with Einstein's general relativity. Each works superbly in its own domain, but they rest on incompatible foundations: a fixed quantum stage versus a dynamical, curved spacetime.",
            "Treating gravity like the other forces fails: quantising the metric naively gives a non-renormalizable theory whose infinities cannot be absorbed. The problem only bites where both theories matter at once — at the Planck scale, and inside black holes and the early universe.",
            "Leading candidate frameworks — string theory and loop quantum gravity — take radically different routes, and experiment offers almost no guidance because the relevant energies are so extreme. It remains the central open problem of fundamental physics.",
        ],
        "history": (
            "Attempts date to the 1930s. Bronstein noted the special difficulty of quantising gravity in 1936; serious programmes grew from the 1960s (DeWitt, Wheeler) onward. The non-renormalizability of perturbative quantum gravity was established in the 1970s–80s."
        ),
        "formulas": [
            {
                "latex": r"S = \frac{c^3}{16\pi G}\int R\,\sqrt{-g}\,d^4x",
                "description": "The Einstein–Hilbert action whose quantisation is the central difficulty.",
                "symbols": {
                    "R": "Ricci scalar curvature",
                    "g": "determinant of the metric tensor",
                    "G": "Newton's gravitational constant",
                    "c": "speed of light",
                },
                "derivation_steps": [
                    "General relativity follows from extremising the Einstein–Hilbert action.",
                    "Expanding the metric as a flat background plus a graviton field gives a quantum field theory of gravitons.",
                    "Loop corrections produce divergences that need infinitely many counterterms — the theory is non-renormalizable, signalling new physics at the Planck scale.",
                ],
            },
        ],
    },
    {
        "slug": "planck_scale",
        "prerequisites": ["quantum_gravity_intro"],
        "overview": [
            "The Planck scale is the regime where quantum and gravitational effects become equally strong, built from the three constants ℏ, c, and G alone. The Planck length is about 1.6×10⁻³⁵ m and the Planck energy about 10¹⁹ GeV.",
            "At these scales the smooth spacetime of relativity is expected to break down: quantum fluctuations of geometry become large, and the very notions of distance and duration may lose meaning. Probing it directly would need a collider the size of a galaxy.",
            "Many quantum-gravity proposals predict a minimum length or a 'foamy' spacetime near the Planck scale, motivating searches for tiny Lorentz-violation effects in light from distant gamma-ray bursts.",
        ],
        "history": (
            "Max Planck noted in 1899 that ℏ, c, and G fix natural units of length, time, and mass independent of any human convention. Their significance as the scale of quantum gravity became clear with later work on spacetime foam (Wheeler, 1955)."
        ),
        "formulas": [
            {
                "latex": r"\ell_P = \sqrt{\frac{\hbar G}{c^3}} \approx 1.6\times10^{-35}\,\text{m}",
                "description": "The Planck length, the natural length scale of quantum gravity.",
                "symbols": {
                    r"\ell_P": "Planck length",
                    r"\hbar": "reduced Planck constant",
                    "G": "gravitational constant",
                    "c": "speed of light",
                },
                "derivation_steps": [
                    "Form the unique length from $\\hbar$, $G$, and $c$ by dimensional analysis.",
                    "Setting a particle's Compton wavelength $\\hbar/mc$ equal to its Schwarzschild radius $2Gm/c^2$ gives a mass — the Planck mass.",
                    "The corresponding length is $\\ell_P = \\sqrt{\\hbar G/c^3}$, where quantum and gravitational scales coincide.",
                ],
            },
        ],
    },
    # ── Observational black-hole physics ────────────────────────────────────
    # Classical GR, but the groundwork the quantum topics below stand on: the
    # horizon is what makes Hawking radiation and the information paradox
    # possible. Overview text is shared with the /simulations page entries in
    # frontend/src/data/topics.tsx so the simulation and the topic agree.
    {
        "slug": "event_horizon",
        "related_simulation": "event_horizon",
        "prerequisites": ["quantum_gravity_intro"],
        "overview": [
            "Pack enough mass into a small enough radius and gravity wins completely: the escape velocity reaches the speed of light. The sphere where that happens is the **event horizon**, and its radius is the **Schwarzschild radius** $r_s = 2GM/c^2$ — for the Sun, about 3 km; for Earth, about 9 mm.",
            "The horizon is *not a solid surface* but a boundary in spacetime. Nothing — not even light — that crosses it can ever return, because every future-pointing path leads inward. From outside you can never watch anything actually cross; infalling light is stretched and dimmed until the object seems to freeze and fade at the edge.",
            "Just outside sits the **photon sphere** at $1.5\\,r_s$, where gravity is strong enough to bend light into a circular orbit. Light aimed close to the hole bends sharply and escapes; aimed closer still, it spirals in and is captured forever.",
        ],
        "history": (
            "Michell (1783) and Laplace (1796) imagined 'dark stars' whose escape velocity exceeded light's. "
            "Schwarzschild found the exact solution in 1916, months after Einstein published general relativity. "
            "That the surface at $r_s$ is a causal boundary rather than a physical singularity was only settled in the late 1950s by Finkelstein."
        ),
        "formulas": [
            {
                "latex": r"r_s = \frac{2GM}{c^2}",
                "description": "The Schwarzschild radius — the event-horizon radius of a non-rotating black hole.",
                "symbols": {
                    "r_s": "Schwarzschild radius",
                    "M": "black-hole mass",
                    "G": "gravitational constant",
                    "c": "speed of light",
                },
                "derivation_steps": [
                    "Set the Newtonian escape velocity equal to the speed of light: $\\sqrt{2GM/r} = c$.",
                    "Solving for $r$ gives $r = 2GM/c^2$.",
                    "The full general-relativistic treatment returns the same radius — the coordinate where the Schwarzschild metric's $g_{tt}$ term vanishes.",
                ],
            },
        ],
    },
    {
        "slug": "gravitational_lensing",
        "related_simulation": "gravitational_lensing",
        "prerequisites": ["event_horizon"],
        "overview": [
            "Mass curves spacetime, and light follows that curvature. A ray passing a mass at impact parameter $b$ is deflected by $\\theta \\approx 4GM/(c^2 b)$ — **exactly twice** the value Newtonian gravity would predict, a discrepancy that confirmed general relativity during the 1919 solar eclipse.",
            "A black hole is a powerful lens. Light from a background star passing on all sides is bent inward, so you see it not once but as **multiple images** — and when the source, hole, and observer line up perfectly, those images merge into a bright circle called an **Einstein ring**.",
            "Lensing is now a working tool: astronomers use it to weigh galaxy clusters, map invisible **dark matter**, and magnify galaxies too distant to see otherwise. The same physics produced the glowing photon ring in the first image of a black hole.",
        ],
        "history": (
            "Einstein computed the full deflection in 1915. Eddington's 1919 eclipse expedition measured it and made Einstein world-famous. "
            "Zwicky proposed galaxies as lenses in 1937; the first lensed quasar (the 'Twin Quasar' Q0957+561) was found in 1979."
        ),
        "formulas": [
            {
                "latex": r"\theta = \frac{4GM}{c^2 b}",
                "description": "Deflection angle of light grazing a mass at impact parameter b.",
                "symbols": {
                    r"\theta": "deflection angle",
                    "b": "impact parameter (closest approach)",
                    "M": "lensing mass",
                    "G": "gravitational constant",
                    "c": "speed of light",
                },
                "derivation_steps": [
                    "Treat the light ray as a null geodesic in the weak-field Schwarzschild metric.",
                    "Integrating the transverse acceleration along the path gives $\\theta = 4GM/c^2 b$.",
                    "A Newtonian corpuscular calculation yields only $2GM/c^2 b$ — the factor of 2 comes from the curvature of space itself, and measuring it is what tested general relativity.",
                ],
            },
        ],
    },
    {
        "slug": "gravitational_time_dilation",
        "related_simulation": "time_dilation",
        "prerequisites": ["event_horizon"],
        "overview": [
            "Time is *not universal*. A clock deeper in a gravitational field ticks more slowly than one far away, by the factor $\\sqrt{1 - r_s/r}$. Near an ordinary star the effect is tiny, but approaching a black hole it grows **without bound**.",
            "To a distant observer, a probe lowered toward the horizon appears to tick ever slower, its light shifting redder and dimmer, until at $r = r_s$ it seems to **freeze entirely** — it never quite crosses. The probe itself feels nothing unusual: it falls through the horizon in *finite proper time* on its own clock.",
            "This is not science-fiction bookkeeping — it is **measurable**. GPS satellites run fast by about 38 microseconds per day from the combined gravitational and motional effects, and must be corrected continuously or positions would drift by kilometres.",
        ],
        "history": (
            "Einstein predicted gravitational redshift in 1907, before general relativity was complete. "
            "Pound and Rebka measured it in a Harvard tower in 1959; Hafele and Keating flew atomic clocks around the world in 1971. "
            "Today every GPS receiver depends on the correction."
        ),
        "formulas": [
            {
                "latex": r"\frac{dt_{\text{local}}}{dt_{\text{far}}} = \sqrt{1 - \frac{r_s}{r}}",
                "description": "Rate of a static clock at radius r relative to one infinitely far away.",
                "symbols": {
                    r"dt_{\text{local}}": "proper time elapsed at radius r",
                    r"dt_{\text{far}}": "coordinate time elapsed far from the mass",
                    "r_s": "Schwarzschild radius",
                    "r": "radial coordinate of the clock",
                },
                "derivation_steps": [
                    "In the Schwarzschild metric, a static observer's proper time obeys $d\\tau^2 = (1 - r_s/r)\\,dt^2$.",
                    "Taking the square root gives the tick-rate ratio $\\sqrt{1 - r_s/r}$.",
                    "As $r \\to r_s$ the factor goes to zero: the distant observer sees the infalling clock freeze, while the infaller's own proper time stays finite.",
                ],
            },
        ],
    },
    {
        "slug": "schwarzschild_black_hole",
        "related_simulation": "schwarzschild",
        "prerequisites": ["event_horizon", "gravitational_lensing"],
        "overview": [
            "The image is *not an artist's impression* — it is a **general-relativistic ray tracer**. For every pixel it launches a light ray backwards from the camera and integrates that ray's **null geodesic** through Schwarzschild spacetime, the exact geometry around a non-rotating, uncharged black hole. It is the same physics that produced Interstellar's Gargantua and the Event Horizon Telescope images.",
            "Because light follows curved spacetime, you see the accretion disk both in front of *and warped up and over the top of* the hole — the far side of the disk is lensed into view above and below the shadow. The bright, near-circular **photon ring** is light that looped around the hole one or more times before escaping to your eye. At the centre sits the **black shadow**: rays that crossed the event horizon and never returned.",
            "The disk is not uniformly bright. Gas orbits at a large fraction of the speed of light, so **relativistic Doppler beaming** makes the side rotating toward you brighter and bluer, while the receding side dims and reddens. **Gravitational redshift** dims light climbing out of the deep well near the horizon. The lensing geometry, photon ring, and shadow are physically exact; the disk's brightness model is realistic but simplified.",
        ],
        "history": (
            "Karl Schwarzschild derived the solution in 1916 while serving on the Russian front, dying months later. "
            "Luminet produced the first computed black-hole image in 1979. "
            "The Event Horizon Telescope published the first direct image — of M87* — in 2019, confirming the predicted shadow and photon ring."
        ),
        "formulas": [
            {
                "latex": r"\frac{d^2 x^\mu}{d\lambda^2} + \Gamma^\mu_{\alpha\beta}\frac{dx^\alpha}{d\lambda}\frac{dx^\beta}{d\lambda} = 0",
                "description": "The geodesic equation — the path light follows through curved spacetime.",
                "symbols": {
                    r"x^\mu": "spacetime coordinates of the ray",
                    r"\lambda": "affine parameter along the ray",
                    r"\Gamma^\mu_{\alpha\beta}": "Christoffel symbols encoding the curvature",
                },
                "derivation_steps": [
                    "Light travels along null geodesics: paths that extremise the spacetime interval with $ds^2 = 0$.",
                    "Extremising gives the geodesic equation, with the Christoffel symbols computed from the Schwarzschild metric.",
                    "Integrating this backwards from the camera for every pixel produces the lensed disk, the photon ring at $1.5\\,r_s$, and the shadow at $2.6\\,r_s$.",
                ],
            },
        ],
    },
    {
        "slug": "hawking_radiation",
        "related_simulation": "hawking",
        # The horizon is what makes the effect possible, so it is a real prereq.
        "prerequisites": ["quantum_vacuum", "quantum_gravity_intro", "event_horizon"],
        "overview": [
            "Black holes are not perfectly black. Applying quantum field theory to the curved spacetime near a horizon, Hawking showed that black holes emit thermal radiation and therefore have a real temperature and entropy.",
            "Heuristically, vacuum fluctuations near the horizon create particle pairs; one falls in carrying negative energy while its partner escapes to infinity, so the hole slowly loses mass. The temperature is inversely proportional to the mass, so smaller holes are hotter.",
            "This means black holes evaporate, ending in a final burst — over timescales vastly longer than the age of the universe for stellar masses. The result ties together gravity, quantum theory, and thermodynamics, and sets up the information paradox.",
        ],
        "history": (
            "Bekenstein argued in 1972 that black holes carry entropy; Stephen Hawking, initially sceptical, derived the radiation in 1974–75, fixing the temperature and confirming the entropy. It remains one of the few concrete results combining gravity and quantum theory."
        ),
        "formulas": [
            {
                "latex": r"T_H = \frac{\hbar c^3}{8\pi G M k_B}",
                "description": "The Hawking temperature of a black hole of mass M — smaller holes are hotter.",
                "symbols": {
                    "T_H": "Hawking temperature",
                    "M": "black-hole mass",
                    r"\hbar": "reduced Planck constant",
                    "G": "gravitational constant",
                    "k_B": "Boltzmann constant",
                },
                "derivation_steps": [
                    "Quantum fields on the black-hole background mix positive- and negative-frequency modes across the horizon.",
                    "The escaping flux has a thermal (Planck) spectrum, defining a temperature.",
                    "Working it out gives $T_H \\propto 1/M$: as the hole radiates and shrinks, it heats up and evaporates ever faster.",
                ],
            },
        ],
    },
    {
        "slug": "black_hole_information",
        "prerequisites": ["hawking_radiation", "measurement"],
        "overview": [
            "If a black hole forms from a pure quantum state and then evaporates into seemingly featureless thermal Hawking radiation, the original information appears to be destroyed. But quantum mechanics forbids that: evolution is unitary and information must be preserved.",
            "This is the black-hole information paradox — a sharp clash between general relativity (which says the interior is causally cut off) and quantum theory (which says information cannot be lost). It has driven decades of work at the frontier of quantum gravity.",
            "Recent progress using the holographic principle and the 'island' formula suggests the radiation does carry the information out, with the entanglement entropy following the Page curve. A complete, agreed resolution is still being worked out.",
        ],
        "history": (
            "Hawking posed the paradox in 1976, arguing information is lost; he conceded a 2004 bet to Preskill. Susskind and 't Hooft championed unitarity via holography; the 2019–20 island/Page-curve calculations marked a major step toward resolution."
        ),
        "formulas": [
            {
                "latex": r"S_{BH} = \frac{k_B c^3 A}{4 G \hbar}",
                "description": "Bekenstein–Hawking entropy: a black hole's entropy is one quarter of its horizon area in Planck units.",
                "symbols": {
                    "S_{BH}": "black-hole entropy",
                    "A": "horizon area",
                    "G": "gravitational constant",
                    r"\hbar": "reduced Planck constant",
                },
                "derivation_steps": [
                    "Combine the first law of black-hole mechanics with the Hawking temperature $T_H$.",
                    "Integrating $dS = dM c^2 / T_H$ yields entropy proportional to the horizon area, not the volume.",
                    "The finite entropy implies a finite number of microstates — information must be stored and ultimately released.",
                ],
            },
        ],
    },
    {
        "slug": "holographic_principle",
        "prerequisites": ["black_hole_information"],
        "overview": [
            "The holographic principle proposes that all the information inside a region of space can be encoded on its boundary, with no more than one bit per Planck area. A volume of reality is described by data living on a lower-dimensional surface — like a hologram.",
            "It was inspired by black-hole entropy scaling with area rather than volume. Its most concrete realisation is the AdS/CFT correspondence, an exact duality between a gravitational theory in a bulk spacetime and a non-gravitational quantum field theory on its boundary.",
            "Holography reframes spacetime and gravity as emergent from the entanglement structure of a boundary quantum theory, and has become a central tool for studying quantum gravity, the information paradox, and even strongly-coupled matter.",
        ],
        "history": (
            "'t Hooft proposed the principle in 1993 and Susskind gave it a string-theory form in 1994. Maldacena's 1997 AdS/CFT correspondence made it precise and is among the most-cited results in theoretical physics."
        ),
        "formulas": [
            {
                "latex": r"S_{\max} = \frac{k_B\, A}{4\,\ell_P^2}",
                "description": "The holographic bound: maximum entropy (information) in a region scales with its boundary area.",
                "symbols": {
                    "S_{\\max}": "maximum entropy of the region",
                    "A": "area of the bounding surface",
                    r"\ell_P": "Planck length",
                },
                "derivation_steps": [
                    "A black hole is the most entropic object that fits in a region, and its entropy is $A/4\\ell_P^2$.",
                    "Any other contents would have less entropy, or would collapse to a larger black hole.",
                    "So the information in any region is bounded by its boundary area — the basis of holography.",
                ],
            },
        ],
    },
    {
        "slug": "string_theory",
        "prerequisites": ["quantum_gravity_intro", "standard_model"],
        "overview": [
            "String theory replaces point particles with tiny one-dimensional vibrating strings. Different vibration modes correspond to different particles, and one mode is automatically a graviton — so the theory contains gravity from the outset, finite and quantum-consistent.",
            "Consistency requires extra spatial dimensions (ten in superstring theory) curled up too small to see, and supersymmetry pairing bosons with fermions. The five superstring theories are now understood as limits of a single eleven-dimensional 'M-theory'.",
            "String theory has produced deep mathematical and physical insights — AdS/CFT, black-hole entropy counting — but has not yet made a testable prediction that distinguishes it from alternatives, and the vast 'landscape' of possible vacua is a major challenge.",
        ],
        "history": (
            "Born around 1968 as a model of the strong force, strings were reinterpreted as a theory of gravity by Scherk and Schwarz in 1974. The 1984 'first superstring revolution' (Green–Schwarz anomaly cancellation) and Witten's 1995 M-theory unification followed."
        ),
        "formulas": [
            {
                "latex": r"T = \frac{1}{2\pi\alpha'}",
                "description": "String tension set by the Regge slope α′; the string length is ℓ_s = √(α′).",
                "symbols": {
                    "T": "string tension",
                    r"\alpha'": "Regge slope (sets the string length scale)",
                },
                "derivation_steps": [
                    "A relativistic string sweeps out a worldsheet; its action is proportional to the worldsheet area (Nambu–Goto).",
                    "The proportionality constant is the tension $T = 1/2\\pi\\alpha'$.",
                    "Quantising the vibrations gives a spectrum of particles, including a massless spin-2 graviton.",
                ],
            },
        ],
    },
    {
        "slug": "loop_quantum_gravity",
        "prerequisites": ["quantum_gravity_intro", "planck_scale"],
        "overview": [
            "Loop quantum gravity quantises spacetime itself rather than adding gravity to a fixed background. It applies quantum principles directly to Einstein's geometry, and finds that area and volume come in discrete units at the Planck scale.",
            "Space is described by spin networks — graphs whose edges carry quanta of area and whose nodes carry quanta of volume; their evolution in time forms 'spin foams'. Geometry is granular, with a smallest possible area of order the Planck length squared.",
            "Unlike string theory, loop quantum gravity needs no extra dimensions or supersymmetry, and it is background-independent. Its challenges are recovering smooth classical spacetime at large scales and making contact with particle physics.",
        ],
        "history": (
            "Founded in the late 1980s by Abhay Ashtekar's reformulation of general relativity, developed by Rovelli, Smolin, and others. The discreteness of area and volume spectra was derived in the mid-1990s."
        ),
        "formulas": [
            {
                "latex": r"A = 8\pi\gamma\,\ell_P^2 \sum_i \sqrt{j_i(j_i+1)}",
                "description": "Quantised area: a surface's area comes in discrete units set by the spins jᵢ piercing it.",
                "symbols": {
                    "A": "area of a surface",
                    r"\gamma": "Barbero–Immirzi parameter",
                    r"\ell_P": "Planck length",
                    "j_i": "spin labels (half-integers) of edges crossing the surface",
                },
                "derivation_steps": [
                    "Reformulate gravity using connection variables, then promote geometric quantities to operators.",
                    "The area operator's eigenvalues depend on spin-network edges crossing the surface.",
                    "The spectrum is discrete, $A \\propto \\sum_i \\sqrt{j_i(j_i+1)}$, so area is fundamentally quantised.",
                ],
            },
        ],
    },
]


class Command(BaseCommand):
    help = "Populate Quantum Gravity-branch topics with full content (run after seed_concepts)."

    @transaction.atomic
    def handle(self, *args, **options):
        run(self, TOPICS, "Quantum Gravity")
