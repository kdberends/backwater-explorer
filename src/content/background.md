# Background

This app computes the **steady-state water level** along a schematic river of 10 km. Steady state means that the discharge $Q$ does not change in time: the water level profile you see is the equilibrium situation for the chosen parameters.

## The Bélanger equation

For gradually varied, steady flow in a channel, the change of water depth $h$ along the river ($x$) follows from the **Bélanger equation** (also called the backwater equation):

$$
\frac{dh}{dx} = \frac{i_b - i_f}{1 - Fr^2}
$$

with

- $i_b$ — bed slope [-]
- $i_f$ — friction slope [-]
- $Fr = \dfrac{u}{\sqrt{g h}}$ — Froude number [-]

The friction slope follows from Manning's formula:

$$
i_f = \frac{u^2 n^2}{R^{4/3}}, \qquad u = \frac{Q}{B h}, \qquad R = \frac{B h}{B + 2h}
$$

where $n$ is the Manning roughness, $B$ the river width and $R$ the hydraulic radius.

## Numerical solution

The flow is subcritical ($Fr < 1$), so the computation starts at the **downstream boundary**, where the water depth is prescribed, and marches upstream with a first-order Euler scheme:

$$
z_{i} = z_{i+1} - \Delta x \, \frac{dh}{dx}
$$

Far upstream the depth approaches the **equilibrium depth** $h_e$, where bed slope and friction slope balance ($i_b = i_f$). The curved transition between the two is the *backwater curve*.

## Interventions

Between *intervention start* and *intervention end* the river can be modified:

- **Depth**: the bed is locally lowered or raised.
- **Widening**: the river is locally widened, which reduces flow velocity and friction.

Both reduce the water level **upstream** of the intervention. Use *Save line* before and after a change, and *Show effect* to see the difference (magnified 10×).

## Particles

Particles in the side view follow a logarithmic velocity profile over the depth. In the top view, the speed at the centre equals the surface speed of the side view and drops to almost zero at the banks.
