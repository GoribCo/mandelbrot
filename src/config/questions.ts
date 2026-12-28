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
      "In the Fractal Charts explorer, the Mandelbrot set and Julia sets zoom up to 10 to the power of 100, a 1 with a hundred zeros. The other 30 fractals zoom up to a trillion times, where the ordinary numbers a browser uses run out of digits.",
  },
  {
    question: "Which fractals can I explore?",
    answer:
      "There are 32. They include the Mandelbrot set, Julia sets, the Burning Ship, the Tricorn, the Newton fractal, the Lyapunov fractal, the Collatz fractal, the Sierpinski triangle, the Dragon curve, the Barnsley fern and the Koch snowflake.",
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
  spider: [
    {
      question: "What is the formula for the Spider fractal?",
      answer:
        "The Spider fractal squares z and adds c, like the Mandelbrot set. It then replaces c with half of c plus the new z. Each pixel sets the first c, and z starts from zero.",
    },
    {
      question: "Why is it called the Spider fractal?",
      answer:
        "The Spider fractal is named after how it looks. Curved legs spread out from one point, and smaller sets of legs grow along the edges of the larger ones.",
    },
  ],
  lambda: [
    {
      question: "What is the Lambda fractal?",
      answer:
        "The Lambda fractal is a map of the formula λz(1 − z). Each pixel is a different λ, and it counts as inside if the values stay small when the formula is repeated from one half.",
    },
    {
      question: "How is the Lambda fractal related to the Mandelbrot set?",
      answer:
        "They are two views of the same thing. Setting c = λ/2 − λ²/4 turns one formula into the other. Each c comes from two values of λ, so the Lambda fractal shows the Mandelbrot set's details twice.",
    },
  ],
  "perpendicular-ship": [
    {
      question: "What is the formula for the Perpendicular Burning Ship?",
      answer:
        "The Perpendicular Burning Ship makes only the imaginary part of z positive, then squares z and adds c. It starts from zero, and each pixel is a different c.",
    },
    {
      question: "How does it differ from the Burning Ship fractal?",
      answer:
        "The Burning Ship makes both the real and imaginary parts of z positive before squaring. The Perpendicular Burning Ship does it only for the imaginary part, which gives a rounded hull and a long tail.",
    },
  ],
  "magnet-2": [
    {
      question: "What is the difference between Magnet type 1 and type 2?",
      answer:
        "Both formulas come from models of magnets. Type 1 squares a fraction built from z², and type 2 squares a longer one built from z³. Type 2 has more irregular pools and a longer chain of buds.",
    },
    {
      question: "What do the colours mean in the Magnet type 2 fractal?",
      answer:
        "The water colours show how many steps a point took to run away or to settle on 1. Land marks points that do neither, however long the formula is repeated.",
    },
  ],
  "sine-julia": [
    {
      question: "What is a sine Julia set?",
      answer:
        "A sine Julia set repeats the formula c sin z, where c is one fixed number and each pixel is a different starting z. It is a Julia set built on a wave instead of a square.",
    },
    {
      question: "Why does the sine Julia set repeat sideways?",
      answer:
        "The sine of a number does not change when you add 2π to it. Starting points that are 2π apart give the same next value, so they behave the same way, and the picture repeats every 2π along the real axis.",
    },
  ],
  collatz: [
    {
      question: "What is the Collatz fractal?",
      answer:
        "The Collatz fractal takes the halve-or-triple rule of the Collatz puzzle and extends it to complex numbers with one smooth formula. Each point is a starting number, and its colour shows how quickly the values run away.",
    },
    {
      question: "Does the Collatz fractal solve the Collatz conjecture?",
      answer:
        "No. The Collatz conjecture says that every positive whole number reaches 1, and it is still unproved. The fractal shows how the numbers around the whole numbers behave, which is a different question.",
    },
  ],
  "power-tower": [
    {
      question: "What is the power tower fractal?",
      answer:
        "The power tower fractal shows what happens when a complex number c is raised to its own power for ever. Points where the tower stays bounded are land, and points where it grows without limit are water. It is also called the tetration fractal.",
    },
    {
      question: "Can an infinite power tower have a finite value?",
      answer:
        "Yes. For ordinary numbers from about 0.066 to 1.445, the tower settles on one value. The square root of 2 is a good example: its infinite power tower equals 2.",
    },
  ],
  biomorph: [
    {
      question: "What is a biomorph?",
      answer:
        "A biomorph is a fractal that looks like a small living thing. It comes from a Julia set formula with an unusual final test: a point counts as part of the creature if either part of z is still small when z runs away.",
    },
    {
      question: "Who discovered biomorphs?",
      answer:
        "Clifford Pickover described biomorphs in a 1986 paper in Computer Graphics Forum. He is said to have found them by accident, through a mistake in a program for drawing Julia sets.",
    },
  ],
  mcmullen: [
    {
      question: "What is a McMullen set?",
      answer:
        "It is the Julia set of the formula z to the power d, plus λ divided by z to the power d. The division throws points near zero outwards, which fills the picture with holes. The formula is usually called a McMullen map.",
    },
    {
      question: "Why are there so many holes in it?",
      answer:
        "Points near zero are thrown far away in one step, which makes the hole in the middle. Any point that reaches that hole later on also escapes, so there is a smaller copy of the hole around each of them.",
    },
  ],
  teardrop: [
    {
      question: "What is the Mandelbrot teardrop?",
      answer:
        "It is the Mandelbrot set drawn with 1/c in place of c. That turns the picture inside out: the land surrounds the water, and the water has the shape of a drop. It is also called the inverse Mandelbrot set.",
    },
    {
      question: "Is the teardrop a different fractal from the Mandelbrot set?",
      answer:
        "It holds the same information. Every point of one picture matches exactly one point of the other, except zero, which matches infinity. Only the shapes are bent, so familiar places appear in new positions.",
    },
  ],
  "cosine-mandelbrot": [
    {
      question: "What is the cosine Mandelbrot set?",
      answer:
        "It is the set of constants c for which repeating c times the cosine of z, starting from zero, stays bounded. It asks the same question as the Mandelbrot set, but with a wave in place of a square.",
    },
    {
      question: "Why does it contain small Mandelbrot sets?",
      answer:
        "Near the top of its wave, the cosine is almost a parabola, and a parabola is what squaring draws. In places where only that part of the wave matters, the formula acts like the one for the Mandelbrot set, and the same shape appears.",
    },
  ],
  "exponential-julia": [
    {
      question: "What is a Cantor bouquet?",
      answer:
        "It is the name for the Julia set of c times e to the z when c lies between 0 and 1/e. It consists of endless separate curves, called hairs, that all run off to the right. The mathematician Robert Devaney studied it in the 1980s.",
    },
    {
      question: "What happens at c = 1/e?",
      answer:
        "Up to 1/e, about 0.368, most points settle on a single value. As soon as a real c passes that number, nothing settles any more, and the Julia set jumps from a bundle of hairs to the entire plane.",
    },
  ],
  glynn: [
    {
      question: "What is the Glynn set?",
      answer:
        "It is the Julia set of the formula z to the power 1.5, plus c, with c = −0.2. It is known for its ring of round shapes that look like trees with coiled crowns.",
    },
    {
      question: "Why are there straight cuts in some of the pictures?",
      answer:
        "A power of 1.5 involves a square root, and every number has two square roots. The computer always picks the same one, and the choice jumps along the negative axis. That jump, and its later echoes, show up as cuts.",
    },
  ],
  "apollonian-gasket": [
    {
      question: "What is an Apollonian gasket?",
      answer:
        "An Apollonian gasket is a fractal made by filling the gaps between touching circles with smaller touching circles, for ever. It is named after the Greek mathematician Apollonius of Perga.",
    },
    {
      question: "What is the dimension of the Apollonian gasket?",
      answer:
        "About 1.3057. That puts it between a line, which has dimension 1, and a filled area, which has dimension 2. The gasket itself has no area, because the circles cover everything else.",
    },
  ],
  "sierpinski-triangle": [
    {
      question: "What is the area of the Sierpinski triangle?",
      answer:
        "Zero. Each round removes a quarter of what is left, so the area shrinks towards nothing. The total length of all the edges, on the other hand, grows without limit.",
    },
    {
      question: "How is the Sierpinski triangle linked to Pascal's triangle?",
      answer:
        "Write out Pascal's triangle and colour every odd number. The coloured numbers form the pattern of the Sierpinski triangle, and the more rows you add, the closer the match.",
    },
  ],
  "sierpinski-carpet": [
    {
      question: "What is the area of the Sierpinski carpet?",
      answer:
        "Zero. Each round removes one ninth of what is left, so the area keeps shrinking by the same share and has no final amount except nothing. The carpet is still one connected piece.",
    },
    {
      question: "What is the dimension of the Sierpinski carpet?",
      answer:
        "About 1.8928, which is log 8 divided by log 3. The carpet is made of eight copies of itself, each a third of the size, and that is what sets the number.",
    },
  ],
  hexaflake: [
    {
      question: "What is a hexaflake?",
      answer:
        "A hexaflake is a fractal made by replacing a hexagon with seven hexagons a third as wide, six in the corners and one in the middle, and repeating that for ever. Its fractal dimension is about 1.7712.",
    },
    {
      question: "What is a pentaflake?",
      answer:
        "It is the same idea with pentagons. Six smaller pentagons fit into a larger one, five in the corners and one upside down in the middle. Set the corners to five in the explorer to see it.",
    },
  ],
  "dragon-curve": [
    {
      question: "How do you make a dragon curve with paper?",
      answer:
        "Fold a long strip of paper in half several times, always in the same direction. Then open it so that every crease makes a right angle, and stand it on its edge. Four or five folds are enough to see the dragon.",
    },
    {
      question: "Does the dragon curve cross itself?",
      answer:
        "No. It touches itself at many corners, but it never crosses. That is why it can fill an area completely, and why several dragons fit together without gaps.",
    },
  ],
  "barnsley-fern": [
    {
      question: "What is the Barnsley fern?",
      answer:
        "It is a fractal that looks like a fern, made by four simple rules that move, turn and shrink the whole picture. Michael Barnsley published it in his book Fractals Everywhere in 1988.",
    },
    {
      question: "How can four rules draw a whole fern?",
      answer:
        "The rules say that the fern is made of smaller copies of itself. One rule covers everything above the lowest leaves, two make the lowest leaves, and one makes the stem. Applied again and again, they settle every detail.",
    },
  ],
  "koch-snowflake": [
    {
      question: "Is the perimeter of the Koch snowflake infinite?",
      answer:
        "Yes. Each round replaces every side with four sides a third as long, so the perimeter grows by a factor of 4/3 every time and never stops growing.",
    },
    {
      question: "What is the area of the Koch snowflake?",
      answer:
        "It is 8/5 of the area of the triangle it starts from. The bumps added in each round cover less and less area, so the total settles on a finite number even though the edge is endless.",
    },
  ],
};
