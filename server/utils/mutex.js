let tail = Promise.resolve();

const runExclusive = async (operation) => {
  const previous = tail;
  let release;
  tail = new Promise((resolve) => {
    release = resolve;
  });

  await previous;
  try {
    return await operation();
  } finally {
    release();
  }
};

module.exports = { runExclusive };
