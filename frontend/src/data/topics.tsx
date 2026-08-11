import type { ReactNode } from 'react'
import type { Track } from '@/types'
import {
  DoubleSlit,
  ParticleInBox,
  Wavefunction,
  QuantumTunneling,
  Superposition,
  Entanglement,
  Uncertainty,
  SternGerlach,
  HarmonicOscillator,
  BlochSphere,
  Photoelectric,
  Blackbody,
  Measurement,
  SchwarzschildBlackHole,
  EventHorizon,
  GravitationalLensing,
  HawkingRadiation,
  GravitationalTimeDilation,
} from '@/components/simulations/registry'

export type Difficulty = 'beginner' | 'intermediate' | 'advanced'

/** Thematic grouping used to break the serial walkthrough into chapters. */
export type TopicCategory = 'foundations' | 'dynamics' | 'information' | 'light-and-matter' | 'black-holes'

export const CATEGORY_META: Record<TopicCategory, { label: string; blurb: string }> = {
  foundations: {
    label: 'Foundations',
    blurb: 'The experiments and principles that forced physics to go quantum.',
  },
  dynamics: {
    label: 'States & Dynamics',
    blurb: 'How quantum states are shaped, confined, and evolve in time.',
  },
  information: {
    label: 'Quantum Information',
    blurb: 'Superposition, entanglement, and the qubit as a unit of computation.',
  },
  'light-and-matter': {
    label: 'Light & Matter',
    blurb: 'Where quantisation first showed up: photons, electrons, and heat.',
  },
  'black-holes': {
    label: 'Black Holes',
    blurb: 'Where gravity, relativity, and quantum theory collide — horizons, lensing, time dilation, and Hawking radiation.',
  },
}

/** Order chapters render in. */
export const CATEGORY_ORDER: TopicCategory[] = [
  'foundations',
  'dynamics',
  'information',
  'light-and-matter',
  'black-holes',
]

/**
 * Which curriculum each chapter belongs to.
 *
 * Every curated chapter here is quantum-physics — this walkthrough predates the
 * Quantum Computing track and covers 18 of the 49 registry simulations. The QC
 * simulations (Grover, Shor, QFT, VQE, surface codes, BB84, ...) are all built
 * and attached to their topics; the simulations page reads them from the API
 * rather than duplicating that content here. See `QCSimulations` in
 * app/simulations/page.tsx.
 */
export const CATEGORY_TRACK: Record<TopicCategory, Track> = {
  foundations: 'quantum-physics',
  dynamics: 'quantum-physics',
  information: 'quantum-physics',
  'light-and-matter': 'quantum-physics',
  'black-holes': 'quantum-physics',
}

export interface Topic {
  id: string
  label: string
  tagline: string
  icon: string
  difficulty: Difficulty
  category: TopicCategory
  /** Narrative explanation, rendered as stacked paragraphs above the animation. */
  explanation: string[]
  /** Bullet takeaways highlighted beside the explanation. */
  keyPoints: string[]
  /** Optional headline equation, shown as a monospace formula chip. */
  equation?: string
  /** One-line "how to read this animation" caption shown beside the sim. */
  simNote?: string
  /** The live, interactive animation for this topic. */
  render: () => ReactNode
}

export const TOPICS: Topic[] = [
  {
    id: 'double_slit',
    label: 'The Double-Slit Experiment',
    tagline: 'Why a single particle interferes with itself.',
    icon: '◈',
    difficulty: 'beginner',
    category: 'foundations',
    equation: 'P(y) = |ψ₁ + ψ₂|²',
    explanation: [
      'Fire particles one at a time at a barrier with two narrow openings. Classically you would expect two bright bands behind the slits. Instead, an interference pattern of many fringes builds up — even though particles arrive one by one and never meet.',
      'Each particle travels as a probability wave that passes through both slits at once. The two paths interfere, and the squared amplitude of the combined wave sets the odds of where the particle lands. Where the waves add you get bright fringes; where they cancel, dark gaps.',
      'Crucially, if you place a detector to learn which slit the particle went through, the interference vanishes and you recover two plain bands. Knowing the path destroys the superposition — measurement changes the outcome.',
    ],
    keyPoints: [
      'A particle behaves like a wave until it is detected.',
      'Probability = |ψ|² of the combined two-path amplitude.',
      'Fringe spacing grows with wavelength, shrinks with slit separation.',
      'Which-path information erases the interference pattern.',
    ],
    simNote:
      'Particles fire one at a time from the left and each lands as a single dot — yet the tally slowly builds the striped interference pattern: bright bands where the two-slit waves add, dark gaps where they cancel.',
    render: () => <DoubleSlit />,
  },
  {
    id: 'particle_in_box',
    label: 'Particle in a Box',
    tagline: 'How confinement quantises energy.',
    icon: '⊞',
    difficulty: 'beginner',
    category: 'dynamics',
    equation: 'Eₙ = n²h² / 8mL²',
    explanation: [
      'Trap a particle between two infinitely high walls. Its wavefunction must vanish at both walls, so only standing waves with a whole number of half-wavelengths fit — exactly like the harmonics of a guitar string.',
      'Because only certain wavelengths are allowed, only certain energies are allowed: E ∝ n². Energy becomes discrete, or "quantised", purely as a consequence of confining the particle. The lowest state still carries non-zero zero-point energy.',
      'Squaring each standing wave gives the probability of finding the particle at each position — with nodes where it is never found. This toy model underlies quantum dots, conjugated molecules, and nanoscale electronics.',
    ],
    keyPoints: [
      'Boundary conditions force ψ = 0 at the walls.',
      'Allowed energies are discrete: Eₙ ∝ n².',
      'There is no zero-energy state — confinement guarantees motion.',
      '|ψₙ|² has n−1 nodes where the particle is never found.',
    ],
    simNote:
      'The coloured curve is a standing-wave state ψₙ and the shaded area is |ψₙ|², the probability of finding the particle at each point. Step up the level n to add more humps and more nodes — points where the particle is never found.',
    render: () => <ParticleInBox />,
  },
  {
    id: 'wavefunction',
    label: 'Wavefunction Evolution',
    tagline: 'How a wave packet spreads through time.',
    icon: '∿',
    difficulty: 'intermediate',
    category: 'dynamics',
    equation: 'iℏ ∂ψ/∂t = Ĥψ',
    explanation: [
      'A free particle can be described by a Gaussian wave packet — a localised bump of probability. The Schrödinger equation tells that packet how to evolve, and the result is that it inevitably spreads out as time passes.',
      'Spreading is the price of localisation: a tightly-pinned position requires a wide spread of momenta, and those momentum components travel at different speeds, smearing the packet. Position and momentum cannot both be sharp — the uncertainty principle in motion.',
      'The complex phase of ψ rotates as it travels, but only |ψ|² — the real probability density — is observable. The total probability always integrates to one, so the packet broadens and flattens rather than vanishing.',
    ],
    keyPoints: [
      'The Schrödinger equation drives the time evolution of ψ.',
      'A localised packet necessarily disperses over time.',
      'Δx · Δp ≥ ℏ/2 — sharper position means fuzzier momentum.',
      'Only |ψ|² is measurable; the phase stays hidden.',
    ],
    simNote:
      'The bump is |ψ|², the probability of finding the particle at each position. Watch a tightly localised packet inevitably spread and flatten as it evolves — dispersion the Schrödinger equation forces — while the total area stays pinned at 1.',
    render: () => <Wavefunction />,
  },
  {
    id: 'quantum_tunneling',
    label: 'Quantum Tunneling',
    tagline: 'Passing through walls that should stop you.',
    icon: '→',
    difficulty: 'advanced',
    category: 'dynamics',
    equation: 'T ≈ e^(−2κL)',
    explanation: [
      'Send a particle at a potential barrier taller than its energy. Classically it must bounce back. Quantum mechanically its wavefunction decays inside the barrier rather than stopping dead — and if the barrier is thin enough, a small amplitude survives on the far side.',
      'That surviving amplitude means a real, non-zero chance of finding the particle beyond a wall it could never climb. The transmission probability falls off exponentially with barrier width and height, so tunneling is dramatic only at atomic scales.',
      'Tunneling powers radioactive alpha decay, the scanning tunneling microscope, flash memory, and the proton fusion that lets the Sun shine at temperatures far too low for classical collisions.',
    ],
    keyPoints: [
      'ψ decays exponentially inside a classically forbidden barrier.',
      'Thinner, lower barriers give exponentially higher transmission.',
      'Energy is conserved — tunneling does not "borrow" then repay it.',
      'Real-world payoff: alpha decay, STM imaging, stellar fusion.',
    ],
    simNote:
      'A wave packet strikes the shaded barrier that is taller than its energy. Most of it reflects, but a small amplitude decays through and re-emerges on the far side — a real, non-zero chance of tunnelling through a wall it could never classically climb.',
    render: () => <QuantumTunneling />,
  },
  {
    id: 'superposition',
    label: 'Quantum Superposition',
    tagline: 'Being in many states at once — until you look.',
    icon: '⊕',
    difficulty: 'beginner',
    category: 'information',
    equation: '|ψ⟩ = α|0⟩ + β|1⟩,  |α|² + |β|² = 1',
    explanation: [
      'A quantum system need not be in just one state. It can occupy a weighted sum — a superposition — of several at once. A qubit, the quantum bit, lives as α|0⟩ + β|1⟩, simultaneously a bit of zero and a bit of one.',
      'The complex weights α and β are amplitudes, not probabilities. You never observe the superposition directly: when measured, the state collapses to a single outcome, with probability |α|² for 0 and |β|² for 1. The two must sum to one because something definite always happens.',
      'Superposition is not ignorance about a hidden true value — the interference of the double-slit proves both branches are physically real before measurement. It is the resource that lets a quantum computer explore many possibilities in a single coherent state.',
    ],
    keyPoints: [
      'Amplitudes α, β are complex; probabilities are |α|² and |β|².',
      'Normalisation |α|² + |β|² = 1 — one definite outcome on measurement.',
      'Measurement collapses the superposition to a single basis state.',
      'It is a physical state, not mere lack of knowledge.',
    ],
    simNote:
      'The state α|0⟩ + β|1⟩ hovers between outcomes; the bars show the amplitudes. Trigger a measurement and it snaps to a single 0 or 1, chosen at random with probabilities |α|² and |β|² — repeat to see the odds play out.',
    render: () => <Superposition />,
  },
  {
    id: 'entanglement',
    label: 'Quantum Entanglement',
    tagline: 'Correlations no classical signal can explain.',
    icon: '∞',
    difficulty: 'intermediate',
    category: 'information',
    equation: '|Ψ⁻⟩ = (|01⟩ − |10⟩) / √2',
    explanation: [
      'Two particles can share a single joint state that cannot be written as "particle A is here" and "particle B is there" separately. In the singlet state, neither qubit has a definite spin, yet they are guaranteed to be opposite whenever measured along the same axis.',
      'Measure one and you instantly know the other — even light-years away. Einstein called it "spooky action at a distance", but no usable signal travels: each side alone sees pure randomness, and only by comparing notes through a classical channel do the correlations appear.',
      'Bell\'s theorem turns this into a testable inequality. Real experiments violate it, ruling out any local hidden-variable explanation. Entanglement is the backbone of quantum teleportation, superdense coding, and the speed-ups of quantum computing.',
    ],
    keyPoints: [
      'The joint state cannot be factored into independent parts.',
      'Outcomes are perfectly correlated but individually random.',
      'No faster-than-light signalling — only shared randomness.',
      'Bell-inequality violations rule out local hidden variables.',
    ],
    simNote:
      'Two entangled qubits share one joint state. Measure either and the other’s result is instantly fixed to be correlated — yet each side alone looks perfectly random. Run measurements to watch the paired outcomes line up.',
    render: () => <Entanglement />,
  },
  {
    id: 'uncertainty',
    label: 'The Uncertainty Principle',
    tagline: 'Why sharp position means fuzzy momentum.',
    icon: 'Δ',
    difficulty: 'intermediate',
    category: 'foundations',
    equation: 'Δx · Δp ≥ ℏ / 2',
    explanation: [
      'Heisenberg\'s principle says certain pairs of properties — position and momentum, energy and time — can never both be pinned down at once. The more precisely you fix one, the more the other must blur. This is not clumsy measurement; it is built into the wave nature of matter.',
      'A wavefunction sharply peaked in position is, mathematically, a sum of many different momentum waves — so its momentum is spread wide. Conversely, a single pure momentum is an infinite wave with no definite location. The two descriptions are Fourier transforms of each other, and you cannot make both narrow.',
      'The floor is ℏ/2, an absurdly small number, so the trade-off is invisible for baseballs but dominant for electrons. It explains why atoms don\'t collapse: confining an electron too tightly would spike its momentum and kinetic energy, pushing it back out.',
    ],
    keyPoints: [
      'Conjugate pairs (x,p) cannot both be sharp simultaneously.',
      'Position and momentum wavefunctions are Fourier transforms.',
      'The bound ℏ/2 is fundamental, not a measurement limitation.',
      'It stabilises atoms against collapse into the nucleus.',
    ],
    simNote:
      'Squeeze the position spread Δx and the momentum spread Δp automatically widens — and vice-versa. Watch the two distributions trade width; their product can never dip below ℏ/2, no matter how you tune it.',
    render: () => <Uncertainty />,
  },
  {
    id: 'spin',
    label: 'Quantum Spin & Stern–Gerlach',
    tagline: 'Intrinsic angular momentum that comes in steps.',
    icon: '⇅',
    difficulty: 'intermediate',
    category: 'foundations',
    equation: 'Sz = ±½ ℏ',
    explanation: [
      'Spin is an intrinsic angular momentum carried by particles like electrons — not a literal spinning ball, but a genuine quantum degree of freedom with no classical counterpart. For a spin-½ particle, measuring spin along any axis yields only two values: up or down.',
      'The 1922 Stern–Gerlach experiment sent silver atoms through a non-uniform magnetic field. Classically their random magnetic orientations should smear into one continuous band. Instead the beam split cleanly into two — direct proof that the projection of spin is quantised.',
      'Chain two analysers and it gets stranger: measuring spin along x scrambles a previously definite z-spin, because those components are incompatible observables. Spin underpins the Pauli exclusion principle, magnetism, MRI, and most qubit hardware.',
    ],
    keyPoints: [
      'Spin is intrinsic angular momentum with no classical analogue.',
      'A spin-½ measurement gives only two outcomes: ↑ or ↓.',
      'The beam splits in two — orientation is quantised, not continuous.',
      'Spin components along different axes are incompatible.',
    ],
    simNote:
      'Spin-½ atoms fly through a magnetic field and split into exactly two beams — up and down — never a continuous smear. Chain analysers on different axes to see how measuring one direction scrambles the last.',
    render: () => <SternGerlach />,
  },
  {
    id: 'harmonic_oscillator',
    label: 'Quantum Harmonic Oscillator',
    tagline: 'The most reused model in all of physics.',
    icon: '⌣',
    difficulty: 'advanced',
    category: 'dynamics',
    equation: 'Eₙ = (n + ½) ℏω',
    explanation: [
      'Put a particle in a parabolic potential — a spring — and quantum mechanics delivers a perfectly even ladder of energy levels spaced by ℏω. Unlike the box, the spacing is uniform, which is exactly why the oscillator describes vibrating molecules, phonons in solids, and modes of the electromagnetic field.',
      'The eigenstates are Hermite polynomials times a Gaussian. The ground state (n=0) is a simple bell curve sitting at energy ½ℏω — the zero-point energy that never vanishes. Higher states gain more wiggles and push probability out toward the classical turning points.',
      'Because every smooth potential looks parabolic near its minimum, the harmonic oscillator is the universal first approximation for any bound system. Quantising it is also the gateway to quantum field theory, where each field mode is its own oscillator.',
    ],
    keyPoints: [
      'Energy levels are evenly spaced by ℏω.',
      'Ground-state zero-point energy ½ℏω is irreducible.',
      'Eigenstates are Hermite polynomials × a Gaussian envelope.',
      'It approximates any potential near a stable minimum.',
    ],
    simNote:
      'The parabola is the potential well and the stacked lines are the evenly-spaced energy levels Eₙ = (n+½)ℏω. Notice the lowest level sits above the floor — zero-point energy the particle can never give up.',
    render: () => <HarmonicOscillator />,
  },
  {
    id: 'qubit',
    label: 'The Qubit & Bloch Sphere',
    tagline: 'Every pure single-qubit state on one sphere.',
    icon: '⦿',
    difficulty: 'advanced',
    category: 'information',
    equation: '|ψ⟩ = cos(θ/2)|0⟩ + e^{iφ} sin(θ/2)|1⟩',
    explanation: [
      'A classical bit is 0 or 1. A qubit\'s pure states form a continuous surface — the Bloch sphere. The north pole is |0⟩, the south pole |1⟩, and every other point is a superposition set by a polar angle θ and an azimuthal phase φ.',
      'The phase φ is invisible to a single measurement (which only sees the z-projection) but absolutely real: it controls interference, and rotating it is how algorithms steer probability. Logic gates are rotations of the sphere — X flips the poles, Z twists the phase, and the Hadamard H turns a pole into the equator, building superposition.',
      'Mixed or noisy states sit inside the ball rather than on its surface, and the radius measures how "quantum" the state still is. The Bloch picture is the everyday map quantum-computing engineers use to reason about one qubit at a time.',
    ],
    keyPoints: [
      'Pure qubit states = points on a sphere; angles θ, φ set the state.',
      'Only the z-projection is measured: P(0) = (1 + z)/2.',
      'Gates are rotations — X, Z, and H move the state vector.',
      'The hidden phase φ drives quantum interference.',
    ],
    simNote:
      'Every single-qubit state is one point on this sphere: the poles are |0⟩ and |1⟩ and the equator is equal superposition. Drag to rotate — the arrow is the qubit’s state vector, and gates rotate it around the ball.',
    render: () => <BlochSphere />,
  },
  {
    id: 'photoelectric',
    label: 'The Photoelectric Effect',
    tagline: 'The experiment that proved light is quantised.',
    icon: '☀',
    difficulty: 'beginner',
    category: 'light-and-matter',
    equation: 'KEmax = hf − φ',
    explanation: [
      'Shine light on a metal and electrons can be knocked loose. Classically, brighter light carries more energy, so it should always eventually free electrons. Experiment said otherwise: below a threshold frequency, no electrons emerge no matter how intense the beam.',
      'Einstein\'s 1905 explanation — which won him the Nobel Prize — was that light arrives as discrete packets, photons, each with energy hf. One photon ejects at most one electron. Only if hf exceeds the metal\'s work function φ does the electron escape, carrying the surplus as kinetic energy.',
      'So frequency, not brightness, sets whether and how energetically electrons fly off; intensity only sets how many. This particle-like behaviour of light, alongside its wave-like interference, is the heart of wave–particle duality and launched quantum theory.',
    ],
    keyPoints: [
      'Light comes in photons of energy E = hf.',
      'No emission below the threshold frequency f₀ = φ/h.',
      'Electron kinetic energy depends on frequency, not intensity.',
      'Intensity controls the number of ejected electrons only.',
    ],
    simNote:
      'Light strikes the metal and knocks electrons loose only when each photon’s energy hf clears the work function. Dim high-frequency light ejects electrons; intense low-frequency light does nothing. Raise the frequency and the ejected electrons leave faster.',
    render: () => <Photoelectric />,
  },
  {
    id: 'blackbody',
    label: 'Blackbody Radiation',
    tagline: 'The catastrophe that started it all, in 1900.',
    icon: '◐',
    difficulty: 'intermediate',
    category: 'light-and-matter',
    equation: 'B(λ,T) ∝ 1 / [λ⁵ (e^{hc/λkT} − 1)]',
    explanation: [
      'Any warm object glows with a characteristic spectrum that depends only on its temperature. Classical physics (the Rayleigh–Jeans law) predicted the intensity should grow without bound at short wavelengths — the absurd "ultraviolet catastrophe" where a fireplace would emit infinite energy.',
      'In 1900 Max Planck fixed it with a radical assumption: energy is exchanged only in discrete bundles of size E = hf. That quantisation suppresses the high-frequency modes and bends the curve back to zero, matching experiment perfectly. It was the first appearance of the quantum.',
      'The spectrum\'s peak shifts to shorter wavelengths as temperature rises (Wien\'s law), which is why a heated metal glows red, then white, then bluish. The total radiated power climbs as T⁴ (Stefan–Boltzmann). This is how we read the temperatures of stars.',
    ],
    keyPoints: [
      'Classical theory diverges at short λ — the ultraviolet catastrophe.',
      'Planck quantised energy as E = hf to tame the spectrum.',
      'Peak wavelength shifts as 1/T (Wien\'s displacement law).',
      'Total power scales as T⁴ (Stefan–Boltzmann).',
    ],
    simNote:
      'The curve is emitted intensity versus wavelength at a set temperature. Heat the body and the peak brightens and slides toward blue (Wien’s law). The dashed classical curve blows up at short wavelengths — the “ultraviolet catastrophe” that quantisation cured.',
    render: () => <Blackbody />,
  },
  {
    id: 'measurement',
    label: 'Measurement & Collapse',
    tagline: 'How the spread of possibility becomes one fact.',
    icon: '◎',
    difficulty: 'advanced',
    category: 'foundations',
    equation: 'P(x) = |ψ(x)|²   (Born rule)',
    explanation: [
      'Between observations a quantum system evolves smoothly and deterministically through the Schrödinger equation, spread across many possibilities at once. Measurement is the abrupt exception: the wavefunction "collapses" to a single eigenstate, and the spread of amplitude becomes one definite, random outcome.',
      'The Born rule fixes the odds: the probability of an outcome is the squared magnitude of its amplitude, |ψ|². Any one result is unpredictable, but repeat the experiment on identically prepared systems and the tally of outcomes reconstructs |ψ|² exactly.',
      'Why and how collapse happens — or whether it "really" happens at all — is the measurement problem, the field\'s deepest open question. Interpretations differ: Copenhagen takes collapse as primitive, many-worlds denies it, and decoherence explains why we never see superpositions of everyday objects.',
    ],
    keyPoints: [
      'Unitary evolution between measurements; abrupt collapse upon one.',
      'Outcomes are random, weighted by the Born rule |ψ|².',
      'Repeated trials rebuild the full probability distribution.',
      'The "why" of collapse is the unresolved measurement problem.',
    ],
    simNote:
      'Before you look, the state is spread across possible outcomes (the distribution). Each measurement collapses it to one random result weighted by |ψ|²; take many measurements and the running tally rebuilds the full distribution.',
    render: () => <Measurement />,
  },
  {
    id: 'schwarzschild_black_hole',
    label: 'Schwarzschild Black Hole (GR ray-traced)',
    tagline: 'A real black hole, rendered by tracing light through curved spacetime.',
    icon: '⬤',
    difficulty: 'advanced',
    category: 'black-holes',
    equation: 'd²xᵘ/dλ² + Γᵘ_αβ (dxᵃ/dλ)(dxᵝ/dλ) = 0',
    explanation: [
      'This is not an artist\'s impression — it is a general-relativistic ray tracer. For every pixel it launches a light ray backwards from the camera and integrates that ray\'s null geodesic through Schwarzschild spacetime, the exact geometry around a non-rotating, uncharged black hole. It is the same physics that produced Interstellar\'s Gargantua and the Event Horizon Telescope images.',
      'Because light follows curved spacetime, you see the accretion disk both in front of and warped up and over the top of the hole — the far side of the disk is lensed into view above and below the shadow. The bright, near-circular photon ring is light that looped around the hole one or more times before escaping to your eye. At the centre sits the black shadow: rays that crossed the event horizon and never returned.',
      'The disk is not uniformly bright. Gas orbits at a large fraction of the speed of light, so relativistic Doppler beaming makes the side rotating toward you brighter and bluer, while the receding side dims and reddens. Gravitational redshift dims light climbing out of the deep well near the horizon. The lensing geometry, photon ring, and shadow here are physically exact; the disk\'s brightness model is realistic but simplified.',
    ],
    keyPoints: [
      'Per-pixel null-geodesic integration through the Schwarzschild metric.',
      'The photon ring is light that orbited the hole before escaping.',
      'The far side of the disk is gravitationally lensed above/below the shadow.',
      'Doppler beaming brightens the approaching side; redshift dims the near-horizon light.',
    ],
    simNote:
      'A true general-relativistic ray trace. The black disk is the shadow inside the event horizon; the sharp bright loop around it is the photon ring; the accretion disk is lensed up and over the top so you see its far side above the hole. The brighter side is Doppler-beamed toward you. Use the controls to orbit, tilt the view, or hide the disk.',
    render: () => <SchwarzschildBlackHole />,
  },
  {
    id: 'event_horizon',
    label: 'The Event Horizon',
    tagline: 'The one-way boundary where escape becomes impossible.',
    icon: '⬤',
    difficulty: 'beginner',
    category: 'black-holes',
    equation: 'r_s = 2GM / c²',
    explanation: [
      'Pack enough mass into a small enough radius and gravity wins completely: the escape velocity reaches the speed of light. The sphere where that happens is the event horizon, and its radius is the Schwarzschild radius r_s = 2GM/c² — for the Sun, about 3 km; for Earth, about 9 mm.',
      'The horizon is not a solid surface but a boundary in spacetime. Nothing — not even light — that crosses it can ever return, because every future-pointing path leads inward. From outside you can never watch anything actually cross; infalling light is stretched and dimmed until the object seems to freeze and fade at the edge.',
      'Just outside sits the photon sphere at 1.5 r_s, where gravity is strong enough to bend light into a circular orbit. Light aimed close to the hole bends sharply and escapes; aimed closer still, it spirals in and is captured forever.',
    ],
    keyPoints: [
      'Event horizon radius: r_s = 2GM/c² — set only by the mass.',
      'Escape velocity at the horizon equals the speed of light.',
      'The horizon is a one-way causal boundary, not a physical surface.',
      'The photon sphere (1.5 r_s) lets light orbit the hole.',
    ],
    simNote:
      'Cyan light rays stream in from the left. Rays aimed wide bend and escape; rays that cross the glowing circle — the event horizon at r_s — turn red and are captured forever. The dashed ring is the photon sphere at 1.5 r_s, where light can orbit. The counter tracks captured vs. escaped.',
    render: () => <EventHorizon />,
  },
  {
    id: 'gravitational_lensing',
    label: 'Gravitational Lensing',
    tagline: 'Bending starlight into rings and multiple images.',
    icon: '◉',
    difficulty: 'intermediate',
    category: 'black-holes',
    equation: 'θ = 4GM / c²b',
    explanation: [
      'Mass curves spacetime, and light follows that curvature. A ray passing a mass at impact parameter b is deflected by θ ≈ 4GM/(c²b) — exactly twice the value Newtonian gravity would predict, a discrepancy that confirmed general relativity during the 1919 solar eclipse.',
      'A black hole is a powerful lens. Light from a background star passing on all sides is bent inward, so you see it not once but as multiple images — and when the source, hole, and observer line up perfectly, those images merge into a bright circle called an Einstein ring.',
      'Lensing is now a working tool: astronomers use it to weigh galaxy clusters, map invisible dark matter, and magnify galaxies too distant to see otherwise. The same physics produced the glowing photon ring in the first image of a black hole.',
    ],
    keyPoints: [
      'Deflection θ = 4GM/c²b — twice the Newtonian prediction.',
      'Misaligned sources produce multiple lensed images.',
      'Perfect alignment yields an Einstein ring.',
      'Used to weigh clusters and probe dark matter.',
    ],
    simNote:
      'A background star (the dim blue dot) drifts behind the hole. Its light bends into two bright lensed images on either side; when the star lines up directly behind the hole, those images merge into the golden Einstein ring.',
    render: () => <GravitationalLensing />,
  },
  {
    id: 'gravitational_time_dilation',
    label: 'Gravitational Time Dilation',
    tagline: 'Clocks run slow deep in a gravity well.',
    icon: '◷',
    difficulty: 'intermediate',
    category: 'black-holes',
    equation: 'dt_local/dt_far = √(1 − r_s/r)',
    explanation: [
      'Time is not universal. A clock deeper in a gravitational field ticks more slowly than one far away, by the factor √(1 − r_s/r). Near an ordinary star the effect is tiny, but approaching a black hole it grows without bound.',
      'To a distant observer, a probe lowered toward the horizon appears to tick ever slower, its light shifting redder and dimmer, until at r = r_s it seems to freeze entirely — it never quite crosses. The probe itself feels nothing unusual: it falls through the horizon in a finite time on its own clock.',
      'This is not science fiction bookkeeping — it is measurable. GPS satellites run fast by about 38 microseconds per day from the combined gravitational and motional effects, and must be corrected continuously or positions would drift by kilometres.',
    ],
    keyPoints: [
      'Local clocks slow by √(1 − r_s/r) relative to a distant clock.',
      'At the horizon the rate hits zero — infall appears to freeze from outside.',
      'The infalling observer crosses in finite proper time.',
      'Real and essential: GPS corrects for it every day.',
    ],
    simNote:
      'Two identical clocks: the distant one (cyan) ticks at full speed, while the one lowered toward the hole ticks slower and reddens as it nears the horizon, where its rate falls to zero. Watch the two hands drift steadily out of sync.',
    render: () => <GravitationalTimeDilation />,
  },
  {
    id: 'hawking_radiation',
    label: 'Hawking Radiation',
    tagline: 'Why black holes are not quite black.',
    icon: '✦',
    difficulty: 'advanced',
    category: 'black-holes',
    equation: 'T_H = ℏc³ / 8πGMk_B',
    explanation: [
      'Combine quantum theory with the event horizon and black holes stop being perfectly black. The vacuum everywhere seethes with virtual particle–antiparticle pairs; at the horizon a pair can be split, one falling in while the other escapes to infinity as real radiation — this is Hawking radiation.',
      'The escaping particle carries away energy, so the hole must lose mass. The temperature T_H ∝ 1/M means smaller holes are hotter: a stellar black hole is colder than deep space, but as it shrinks it radiates faster, heats up, and ends in a final burst. This makes black holes thermodynamic objects with an entropy set by their horizon area.',
      'Hawking radiation drives the information paradox: if a hole evaporates completely into seemingly random thermal radiation, what happens to the information about everything that fell in? Reconciling that with quantum mechanics — which forbids information loss — remains one of the deepest problems linking gravity and quantum theory.',
    ],
    keyPoints: [
      'Horizon-split vacuum pairs let one particle escape as radiation.',
      'Temperature T_H ∝ 1/M — smaller holes are hotter and evaporate faster.',
      'Black holes carry entropy proportional to horizon area.',
      'Evaporation raises the still-open information paradox.',
    ],
    simNote:
      'Virtual particle pairs split at the horizon: one escapes as purple Hawking radiation while its partner falls in, slowly shrinking the hole. As the mass drops the hole grows hotter and radiates faster — watch it accelerate toward a final burst.',
    render: () => <HawkingRadiation />,
  },
]
