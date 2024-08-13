import { AnimationClip } from "three";
import { paths } from "../systems/userinput/paths";

export const ANIMATIONS = {
  IDLE: "Idle",
  WALKING: "Walking",
  WALKING_BACKWARD: "WalkingBackwards",
  WALKING_LEFT: "LeftStrafeWalk",
  WALKING_RIGHT: "RightStrafeWalk",
  RUNNING: "Running",
  RUNNING_BACKWARD: "RunningBackward",
  RUNNING_LEFT: "LeftStrafe",
  RUNNING_RIGHT: "RightStrafe",
  FLYING: "Fly"
};

// Component to handle animation state changes based on input
AFRAME.registerComponent("avatar-animation-change", {
  userinput: null,

  init() {
    this.userinput = AFRAME.scenes[0].systems.userinput;
  },

  tick() {
    const vector = this.userinput.get(paths.actions.characterAcceleration);
    const boost = this.userinput.get(paths.actions.boost);

    if (vector) {
      const [right, front] = vector;
      console.log("Mobile Vector:", vector, "Right:", right, "Front:", front); // Log vector values
      const isRunning = boost || Math.abs(right) > 1 || Math.abs(front) > 1;

      if (front === 0 && right === 0) {
        console.log("Setting Idle Animation");
        this.setCurrentAnimation(ANIMATIONS.IDLE);
      } else if (Math.abs(front) < Math.abs(right)) {
        if (right > 0) {
          console.log("Setting", isRunning ? "Running Right" : "Walking Right", "Animation");
          this.setCurrentAnimation(isRunning ? ANIMATIONS.RUNNING_RIGHT : ANIMATIONS.WALKING_RIGHT);
        } else {
          console.log("Setting", isRunning ? "Running Left" : "Walking Left", "Animation");
          this.setCurrentAnimation(isRunning ? ANIMATIONS.RUNNING_LEFT : ANIMATIONS.WALKING_LEFT);
        }
      } else {
        if (front > 0) {
          console.log("Setting", isRunning ? "Running" : "Walking", "Animation");
          this.setCurrentAnimation(isRunning ? ANIMATIONS.RUNNING : ANIMATIONS.WALKING);
        } else {
          console.log("Setting", isRunning ? "Running Backward" : "Walking Backward", "Animation");
          this.setCurrentAnimation(isRunning ? ANIMATIONS.RUNNING_BACKWARD : ANIMATIONS.WALKING_BACKWARD);
        }
      }
    }
  },

  setCurrentAnimation(animationName) {
    const attrs = this.el.getAttribute("networked-avatar");
    console.log("Setting Animation to:", animationName); // Log the animation being set

    if (attrs.avatar_pose !== animationName) {
      this.el.setAttribute("networked-avatar", { avatar_pose: animationName });
    }
  }
});

// Component to handle animation playback using AnimationMixer
AFRAME.registerComponent("avatar-animation-play", {
  animations: null,
  clock: null,
  mixer: null,
  currentAnimationName: null,

  init() {
    this.animations = this.findAnimations();
    this.avatarRoot = this.findAvatarRoot();
    this.mixer = new THREE.AnimationMixer(this.avatarRoot);
    this.networkedAvatar = this.findNetworkAvatarEl(this.el);
  },

  remove() {
    if (this.mixer) {
      this.mixer.stopAllAction();

      if (this.avatarRoot) {
        this.mixer.uncacheRoot(this.avatarRoot);
      }
    }
  },

  findNetworkAvatarEl() {
    let currentObject = this.el;

    while (!(currentObject.components && currentObject.components["networked-avatar"])) {
      currentObject = currentObject.parentEl;

      if (!currentObject) {
        return null;
      }
    }

    return currentObject;
  },

  findAvatarRoot() {
    let currentObject = this.el.object3D;

    while (currentObject.name !== "AvatarRoot") {
      currentObject = currentObject.parent;

      if (!currentObject) {
        return null;
      }
    }

    return currentObject;
  },

  findAnimations() {
    let currentObject = this.el.object3D;

    while (currentObject.animations.length === 0) {
      currentObject = currentObject.parent;

      if (!currentObject) {
        return [];
      }
    }

    return currentObject.animations;
  },

  playAnimation(animationName) {
    if (this.currentClip) {
      this.mixer.stopAllAction();
      this.mixer.uncacheClip(this.currentClip);
    }

    this.currentClip = AnimationClip.findByName(this.animations, animationName);

    if (this.currentClip) {
      this.mixer.stopAllAction();
      const action = this.mixer.clipAction(this.currentClip);
      action.clampWhenFinished = true;
      action.timeScale = 1; // Adjust animation speed as needed

      if (animationName === ANIMATIONS.IDLE) {
        action.paused = true;
      }

      action.play();
    }
  },

  tick(t, dt) {
    this.mixer && this.mixer.update(dt / 1000);

    const attrs = this.networkedAvatar.getAttribute("networked-avatar");

    if (this.currentAnimationName !== attrs.avatar_pose) {
      this.playAnimation(attrs.avatar_pose);
      this.currentAnimationName = attrs.avatar_pose; // Removed the extra closing parenthesis
    }
  }
});
