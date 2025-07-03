import { isTagged } from "../components/tags";

export class HoldableButtonSystem {
  tick() {
    const interaction = AFRAME.scenes[0].systems.interaction;
    const heldLeft = interaction.state.leftRemote.held;
    const heldRight = interaction.state.rightRemote.held;

    if (this.heldRight && this.heldRight !== heldRight) {
      isTagged(this.heldRight, "holdableButton") &&
        this.heldRight.object3D.dispatchEvent({
          type: "holdable-button-up",
          object3D: interaction.options.rightRemote.entity.object3D
        });
    }
    if (heldRight && this.prevHeldRight !== heldRight) {
      isTagged(this.heldRight, "holdableButton") &&
        heldRight.object3D.dispatchEvent({
          type: "holdable-button-down",
          object3D: interaction.options.rightRemote.entity.object3D
        });
    }

    this.heldRight = heldRight;
    this.prevHeldRight = heldRight;

    if (this.heldLeft && this.heldLeft !== heldLeft) {
      isTagged(this.heldLeft, "holdableButton") &&
        this.heldLeft.object3D.dispatchEvent({
          type: "holdable-button-up",
          object3D: interaction.options.leftRemote.entity.object3D
        });
    }
    if (heldLeft && this.prevHeldLeft !== heldLeft) {
      isTagged(this.heldLeft, "holdableButton") &&
        heldLeft.object3D.dispatchEvent({
          type: "holdable-button-down",
          object3D: interaction.options.leftRemote.entity.object3D
        });
    }

    this.prevHeldLeft = heldLeft;
  }
}

const hasButtonComponent = (function () {
  const BUTTON_COMPONENT_NAMES = [
    "icon-button",
    "text-button",
    "pin-networked-object-button",
    "mic-button",
    "inspect-button"
  ];
  return function hasButtonComponent(components) {
    // Add null/undefined check to prevent the error
    if (!components) {
      return false;
    }
    
    for (let i = 0; i < BUTTON_COMPONENT_NAMES.length; i++) {
      if (components[BUTTON_COMPONENT_NAMES[i]]) {
        return true;
      }
    }
    return false;
  };
})();

function getHoverableButton(hovered) {
  if (!hovered) return null;

  // Add null check for components to prevent error
  if (
    (hovered.components && hasButtonComponent(hovered.components)) ||
    hovered.classList.contains("teleport-waypoint-icon") ||
    hovered.classList.contains("occupiable-waypoint-icon")
  ) {
    return hovered;
  }
  if (hovered.children) {
    // TODO: not sure if looping thru children here is desireable, but we did this to accomodate the rounded-button mixins
    for (let i = 0; i < hovered.children.length; i++) {
      if (
        (hovered.children[i].components && hasButtonComponent(hovered.children[i].components)) ||
        hovered.children[i].classList.contains("teleport-waypoint-icon") ||
        hovered.children[i].classList.contains("occupiable-waypoint-icon")
      ) {
        return hovered.children[i];
      }
    }
  }
  return null;
}

function dispatch(el, event) {
  if (el && el.object3D) {
    el.object3D.dispatchEvent(event);
  }
}

const HOVERED = { type: "hovered" };
const UNHOVERED = { type: "unhovered" };

export class HoverButtonSystem {
  tick() {
    const interaction = AFRAME.scenes[0].systems.interaction;
    const button = getHoverableButton(interaction.state.rightRemote.hovered);
    const button2 = getHoverableButton(interaction.state.leftRemote.hovered);

    if (this.prevButton && this.prevButton !== button) {
      dispatch(this.prevButton, UNHOVERED);
    }

    if (button && this.prevButton !== button) {
      dispatch(button, HOVERED);
    }

    this.prevButton = button;

    // TODO: hover should respect both remotes
    if (this.prevButtonLeft && this.prevButtonLeft !== button2) {
      dispatch(this.prevButtonLeft, UNHOVERED);
    }

    if (button2 && this.prevButtonLeft !== button2) {
      dispatch(button2, HOVERED);
    }

    this.prevButtonLeft = button2;
  }
}