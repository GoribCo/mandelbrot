import type { FractalKind } from "../lib/formulas.ts";

/** Each answer must make sense by itself, because search and AI tools quote it alone. */
export interface Question {
  question: string;
  answer: string;
}

export const SITE_QUESTIONS: readonly Question[] = [
  {
    question: "What is a fractal?",
    answer:
      "A fractal is a shape that keeps showing new detail however far you zoom in. Many fractals, including the Mandelbrot set, come from repeating one short formula and recording what happens at each point.",
  },
  {
    question: "Is Fractal Charts free?",
    answer:
      "Yes. Fractal Charts is free, needs no account and has nothing to install. It is made by GoribCo and runs in any modern web browser.",
  },
  {
    question: "How far can I zoom in?",
    answer:
      "The Fractal Charts explorer zooms up to a trillion times. Beyond that, the ordinary numbers a browser uses run out of digits, and neighbouring pixels would become the same point.",
  },
  {
    question: "Which fractals can I explore?",
    answer:
      "There are twelve: the Mandelbrot set, Julia sets, the Burning Ship, Celtic, Buffalo, Tricorn, Multibrot sets, Phoenix, the Newton fractal, Nova, Magnet and Lyapunov.",
  },
];

export const FRACTAL_QUESTIONS: Record<FractalKind, readonly Question[]> = {
  mandelbrot: [
    {
      question: "Who discovered the Mandelbrot set?",
      answer:
        "Credit is disputed. Robert Brooks and Peter Matelski drew a rough picture of it in a paper they circulated in 1979 and published in 1981. Benoit Mandelbrot, working separately, drew it from late 1979 and made it famous. Adrien Douady and John Hubbard named the set after him.",
    },
    {
      question: "Is the Mandelbrot set infinite?",
      answer:
        "No, but its edge is endlessly detailed. The Mandelbrot set fits inside a circle of radius 2, and its area is estimated at about 1.507. Mitsuhiro Shishikura proved that its boundary has a fractal dimension of 2, the highest possible on a plane.",
    },
  ],
  julia: [
    {
      question: "What is the difference between the Mandelbrot set and a Julia set?",
      answer:
        "Both repeat z² + c. For the Mandelbrot set, z starts at zero and each pixel is a different c. For a Julia set, c is fixed and each pixel is a different starting z. There is one Mandelbrot set and one Julia set for every value of c.",
    },
    {
      question: "Why are some Julia sets connected and others dust?",
      answer:
        "It depends on what happens to zero. If repeating z² + c from zero stays bounded, the Julia set is one connected piece. If it escapes, the set breaks into separate points. The values of c that stay bounded are exactly the Mandelbrot set.",
    },
  ],
  "burning-ship": [
    {
      question: "Why is it called the Burning Ship fractal?",
      answer:
        "The Burning Ship fractal is named after how it looks. Zoom in along the real axis, to the left of the main shape, and you find what looks like a ship in flames, with tall masts and rigging. Pictures are usually flipped so that the ship floats upright.",
    },
    {
      question: "How does the Burning Ship differ from the Mandelbrot set?",
      answer:
        "The Burning Ship makes the real and imaginary parts of z positive before each squaring. The Mandelbrot set does not. That one change breaks the symmetry and creates straight, mast-like structures.",
    },
  ],
  celtic: [
    {
      question: "What is the formula for the Celtic fractal?",
      answer:
        "The Celtic fractal squares z, makes the real part of the result positive, leaves the imaginary part alone and adds c. It starts from z = 0, and each pixel is a different c.",
    },
    {
      question: "How is the Celtic fractal related to the Mandelbrot set?",
      answer:
        "The Celtic fractal is the Mandelbrot formula with one extra step, an absolute value on the real part of z². On the real axis that step changes nothing, so the two sets match exactly there.",
    },
  ],
  buffalo: [
    {
      question: "What is the formula for the Buffalo fractal?",
      answer:
        "The Buffalo fractal squares z, makes both the real and imaginary parts of the result positive, and adds c. It starts from z = 0, and each pixel is a different c. Some programs use the name Buffalo for other, related formulas.",
    },
    {
      question: "What is the difference between the Buffalo and Celtic fractals?",
      answer:
        "The Celtic fractal makes only the real part of z² positive. The Buffalo fractal makes both parts positive. The extra fold removes the top-to-bottom symmetry that the Celtic fractal has.",
    },
  ],
  tricorn: [
    {
      question: "Is the Tricorn the same as the Mandelbar set?",
      answer:
        "Yes. Tricorn and Mandelbar set are two names for the same fractal. Tricorn describes its three corners, and Mandelbar refers to the bar written over z to show that it is reflected.",
    },
    {
      question: "Why does the Tricorn have three corners?",
      answer:
        "The Tricorn repeats the square of the reflected z, plus c. Turning c by a third of a circle turns every step of its orbit by the same amount, so all three positions behave alike and the shape repeats three times.",
    },
  ],
  multibrot: [
    {
      question: "What is a Multibrot set?",
      answer:
        "A Multibrot set is a Mandelbrot set with a different power. It repeats z to the power d, plus c, starting from zero. When d is 2 it is the ordinary Mandelbrot set.",
    },
    {
      question: "How many lobes does a Multibrot set have?",
      answer:
        "A Multibrot set of power d has d − 1 main lobes. Power 3 gives two, power 4 gives three, and power 8 gives seven. As the power rises, the outline gets closer to a circle of radius 1.",
    },
  ],
  phoenix: [
    {
      question: "What is the formula for the Phoenix fractal?",
      answer:
        "The Phoenix fractal repeats z² + c + p times the previous value of z. The best-known version uses c = 0.5667 and p = −0.5, and each pixel is a different starting z.",
    },
    {
      question: "What makes the Phoenix fractal different from a Julia set?",
      answer:
        "A Julia set uses only the current value of z at each step. The Phoenix fractal also uses the value from one step earlier. If that memory, p, is set to zero, the Phoenix becomes an ordinary Julia set.",
    },
  ],
  newton: [
    {
      question: "What do the colours in a Newton fractal mean?",
      answer:
        "Each colour in a Newton fractal stands for one root of an equation. A point takes the colour of the root that Newton's method reaches from there, and darker shades mean it needed more steps.",
    },
    {
      question: "Why does a simple method for finding roots make a fractal?",
      answer:
        "Near a border between two roots, a tiny change in the starting guess can send Newton's method to any of the roots. With three or more roots, every border point touches all the colours at once, which forces endlessly nested detail.",
    },
  ],
  nova: [
    {
      question: "What is the difference between the Nova and Newton fractals?",
      answer:
        "The Newton fractal runs Newton's method from a different starting point at each pixel. The Nova fractal adds a constant c after every step. In the version shown here, each pixel is a different c and every orbit starts from 1.",
    },
    {
      question: "Who invented the Nova fractal?",
      answer:
        "Paul Derbyshire devised the Nova fractal and gave it its name in the mid-1990s. Fractal programs such as Ultra Fractal include it.",
    },
  ],
  magnet: [
    {
      question: "Why is it called the Magnet fractal?",
      answer:
        "The Magnet fractal's formula comes from physics models of how magnets lose their magnetism when heated. The value c stands for the number of directions each tiny magnet in the model can point, though the fractal lets it be any complex number.",
    },
    {
      question: "Does the Magnet fractal contain the Mandelbrot set?",
      answer:
        "It contains shapes that look like it. Small, slightly bent copies of the Mandelbrot set are scattered between the round pools of the Magnet fractal, and its main island has similar buds.",
    },
  ],
  lyapunov: [
    {
      question: "What does a Lyapunov fractal show?",
      answer:
        "A Lyapunov fractal shows where a simple population model settles down and where it turns chaotic. The model switches between two growth rates, A and B, and each point on the picture is a different pair of rates.",
    },
    {
      question: "Who discovered the Lyapunov fractal?",
      answer:
        "Mario Markus, a physicist at the Max Planck Institute of Molecular Physiology, discovered Lyapunov fractals in the late 1980s and published them with Benno Hess in 1989. A 1991 article in Scientific American probably made them popular.",
    },
  ],
};
