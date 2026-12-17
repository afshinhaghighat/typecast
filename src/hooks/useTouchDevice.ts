import { useEffect, useState } from "react";

const coarse = () => typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;

/** True on phones and tablets, where there's no physical keyboard to listen to. */
export function useTouchDevice() {
  const [touch, setTouch] = useState(coarse);
  useEffect(() => {
    const mq = matchMedia("(pointer: coarse)");
    const on = () => setTouch(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return touch;
}
