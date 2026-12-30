import React from "react";
import { Composition } from "remotion";
import { CustomerMotionReel, CustomerMotionProps } from "./CustomerMotionReel";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="CustomerMotionReel"
      component={CustomerMotionReel}
      durationInFrames={360}
      fps={24}
      width={720}
      height={1280}
      defaultProps={{
        mode: "casal",
        theme: "romance",
        title: "Gabriel & Carol",
        subtitle: "Nosso 2026",
        quote: "Obrigado por fazer 2026 ser inesquecível.",
        startDate: "2024-08-12",
        musicFilename: "romance-piano.mp3",
        musicLabel: "Piano Romântico",
        motionStyle: "editorial",
        motionSeed: 2026,
        photos: [
          "/demo-couple.jpg",
          "/demo-sunset.jpg",
          "/demo-dinner.jpg",
          "/demo-cafe.jpg",
          "/demo-friends.jpg",
          "/demo-fireworks.jpg",
        ],
      } satisfies CustomerMotionProps}
    />
  );
};
