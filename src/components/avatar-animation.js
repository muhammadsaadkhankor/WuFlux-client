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

AFRAME.registerComponent("avatar-animation-change", {
  userinput: null,
  isMobile: AFRAME.utils.device.isMobile(),

  init() {
    this.userinput = AFRAME.scenes[0].systems.userinput;
    this.lastPosition = new THREE.Vector3();
    this.currentPosition = new THREE.Vector3();
    this.movementVector = new THREE.Vector3();
  },

  tick() {
    if (this.isMobile) {
      this.handleMobileAnimation();
    } else {
      this.handleDesktopAnimation();
    }
  },

  handleDesktopAnimation() {
    const vector = this.userinput.get(paths.actions.characterAcceleration);
    const boost = this.userinput.get(paths.actions.boost);

    if (vector) {
      const [right, front] = vector;
      const isRunning = boost || Math.abs(right) > 1 || Math.abs(front) > 1;

      if (front === 0 && right === 0) {
        this.setCurrentAnimation(ANIMATIONS.IDLE);
      } else if (Math.abs(front) < Math.abs(right)) {
        if (right > 0) {
          this.setCurrentAnimation(isRunning ? ANIMATIONS.RUNNING_RIGHT : ANIMATIONS.WALKING_RIGHT);
        } else {
          this.setCurrentAnimation(isRunning ? ANIMATIONS.RUNNING_LEFT : ANIMATIONS.WALKING_LEFT);
        }
      } else {
        if (front > 0) {
          this.setCurrentAnimation(isRunning ? ANIMATIONS.RUNNING : ANIMATIONS.WALKING);
        } else {
          this.setCurrentAnimation(isRunning ? ANIMATIONS.RUNNING_BACKWARD : ANIMATIONS.WALKING_BACKWARD);
        }
      }
    }
  },

  handleMobileAnimation() {
    this.el.object3D.getWorldPosition(this.currentPosition);
    this.movementVector.subVectors(this.currentPosition, this.lastPosition);

    const movementMagnitude = this.movementVector.length();
    const isMoving = movementMagnitude > 0.0005; // Sensitivity for detecting movement

    // Set thresholds for walking and running based on movement magnitude
    const walkThreshold = 0.002;  // Slight movement causes walking
    const runThreshold = 0.01;    // Larger movement causes running

    let isRunning = false;
    let isWalking = false;

    if (movementMagnitude > runThreshold) {
      isRunning = true;
    } else if (movementMagnitude > walkThreshold) {
      isWalking = true;
    }

    if (isMoving) {
      // Calculate the angle in relation to the camera's forward direction
      const cameraDirection = new THREE.Vector3();
      this.el.sceneEl.camera.getWorldDirection(cameraDirection);

      const angle = this.movementVector.angleTo(cameraDirection);
      const cross = new THREE.Vector3().crossVectors(cameraDirection, this.movementVector);
      const isLeft = cross.y > 0;

      // Map movement to animations based on angle and speed
      if (angle < Math.PI / 8) {
        this.setCurrentAnimation(isRunning ? ANIMATIONS.RUNNING : ANIMATIONS.WALKING); // Forward
      } else if (angle > 7 * Math.PI / 8) {
        this.setCurrentAnimation(isRunning ? ANIMATIONS.RUNNING_BACKWARD : ANIMATIONS.WALKING_BACKWARD); // Backward
      } else if (isLeft) {
        this.setCurrentAnimation(isRunning ? ANIMATIONS.RUNNING_LEFT : ANIMATIONS.WALKING_LEFT); // Left
      } else {
        this.setCurrentAnimation(isRunning ? ANIMATIONS.RUNNING_RIGHT : ANIMATIONS.WALKING_RIGHT); // Right
      }
    } else {
      this.setCurrentAnimation(ANIMATIONS.IDLE);
    }

    this.lastPosition.copy(this.currentPosition);
  },

  setCurrentAnimation(animationName) {
    const attrs = this.el.getAttribute("networked-avatar");
    if (attrs.avatar_pose !== animationName) {
      this.el.setAttribute("networked-avatar", { avatar_pose: animationName });
    }
  }
});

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
      this.currentAnimationName = attrs.avatar_pose;
    }
  }
});
