/* The small AI of the tasks is in lab.js. */
KIT.practice({ label: 'Commands', tint: LAB.tint, html: r => LAB.html(Array.isArray(r?.[0]) ? r[0] : r.out), placeholder: () => 'learn the cat sat on the mat.', run: LAB.run, grade: (text, t) => LAB.grade(text, t) });
