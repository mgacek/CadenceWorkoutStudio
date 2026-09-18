import "./index.css";
import {Composition} from "remotion";
import {Walkthrough} from "./walkthrough/Walkthrough";
import { MyComposition } from "./Composition";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <MyComposition />
      <Composition id="CadenceWalkthrough" component={Walkthrough} durationInFrames={900} fps={30} width={1920} height={1080} />
    </>
  );
};
