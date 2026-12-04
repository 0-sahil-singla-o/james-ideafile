import app from "./app";
import { env } from "./config/env";
import { connectDatabase } from "./config/database";
import { connectRedis } from "./config/redis";
import { getZeroShotClassifier } from "./config/nli";
import { embeddingService } from "./services/embeddingService";

process.on("unhandledRejection", (reason) => {
  console.error("[process] unhandledRejection:", reason);
});
process.on("uncaughtException", (error) => {
  console.error("[process] uncaughtException:", error);
});

const startServer = async () => {
  try {
    await connectDatabase();
    await connectRedis();

    // BOTH models load in parallel BEFORE server starts accepting requests
    await Promise.all([
      getZeroShotClassifier()
        .then(() => console.log("[nli] model loaded and ready"))
        .catch((err) =>
          console.error(
            "[nli] model warm-up failed (will retry on demand):",
            err,
          ),
        ),
      embeddingService
        .init()
        .then(() => console.log("[embedding] model loaded and ready"))
        .catch((err) =>
          console.error(
            "[embedding] model warm-up failed (will retry on demand):",
            err,
          ),
        ),
    ]);

    // Server only starts AFTER both models are ready
    app.listen(env.PORT, () => {
      console.log(`Server running on port ${env.PORT}`);
    });
  } catch (error) {
    console.error(error);
  }
};

startServer();
// import app from "./app";
// import { env } from "./config/env";

// import { connectDatabase } from "./config/database";
// import { connectRedis } from "./config/redis";
// import { getZeroShotClassifier } from "./config/nli";

// // Last-resort guards: a stray rejection/throw outside the request lifecycle
// // would otherwise silently kill the Node process. Log loudly instead.
// process.on("unhandledRejection", (reason) => {
//   console.error("[process] unhandledRejection:", reason);
// });
// process.on("uncaughtException", (error) => {
//   console.error("[process] uncaughtException:", error);
// });

// const startServer = async () => {
//   try {
//     await connectDatabase();
//     await connectRedis();

//     app.listen(env.PORT, () => {
//       console.log(`Server running on port ${env.PORT}`);

//       // Warm the NLI model at boot. The first load downloads ~1.6GB and needs
//       // ~2.5-3GB RAM; warming here surfaces a missing model / OOM in the logs
//       // immediately instead of failing a user's first classify request.
//       getZeroShotClassifier()
//         .then(() => console.log("[nli] model loaded and ready"))
//         .catch((error) =>
//           console.error("[nli] model warm-up failed (will retry on demand):", error),
//         );
//     });
//   } catch (error) {
//     console.error(error);
//   }
// };

// startServer();
