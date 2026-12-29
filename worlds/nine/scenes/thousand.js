// A field behind the last houses, and a crowd that was already standing when the photographer arrived.
// Six rows of ten, and one too many, squeezed into the third row where there was a gap.
const ROWS = 6, COLS = 10, DX = 1.12, DZ = 2.1;
const BAD_ROW = 3;
const X = c => (c - (COLS - 1) / 2) * DX;
const Z = r => -r * DZ;

const crowd = ({ figure }) => {
  const people = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    people.push(figure(
      { wear: 'uniform', hat: 'cap', fine: .5, face: { open: 0 } },
      { at: [X(c), 0, Z(r)], turn: 180, weight: .8, seed: r * 13 + c * 7 + 1 }));
  }
  // the extra one: in the middle of the third row, between two others, head turned aside
  people.push(figure(
    { wear: 'uniform', hat: 'cap', fine: .5 },
    { at: [0, 0, Z(BAD_ROW)], turn: 180, weight: .8, seed: 999, look: [-58, 0, 4] }));
  return people;
};

export const scenes = [
  { name: 'road', says: 'From the road the field looks like a field of posts, or a fence.',
    from: [0.5, 1.55, 24], look: [0, 0.95, -4], lens: 22,
    make: args => [args.floor(60), args.rod('black', [[-20, 0, 11], [20, 0, 11]], .008),
      args.rod('black', [[3.45, 0, 11], [3.45, 1.18, 11]], .04),
      args.rod('black', [[3.45, 1.0, 11], [14, 1.0, 11]], .008), crowd(args)] },

  { name: 'edge', says: 'From the edge of the field, the rows are very neat.',
    from: [11, 1.55, 1.5], look: [0, 0.85, -4.2], lens: 28,
    make: args => [args.floor(60), crowd(args)] },

  { name: 'rows', says: 'Between two rows, one sees the backs on both sides, and the gap between them.',
    from: [-8.5, 1.55, -5.25], look: [0.5, 1.1, -6.0], lens: 33,
    make: args => [args.floor(60), crowd(args)] },

  { name: 'front', says: 'In front of the one who is too many: the neighbours stand too close, and the head is turned.',
    from: [0.06, 1.42, -8.05], look: [0, 0.98, -6.3], lens: 46,
    make: args => [args.floor(60), crowd(args)] },

  { name: 'portrait', says: 'The picture that was taken at last, and never given to anybody.',
    from: [0, 1.8, 24], look: [0, 0.9, -5.2], lens: 18.5,
    make: args => [args.floor(60), crowd(args)] },
];
