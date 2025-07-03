AFRAME.registerComponent("dtalk-object-menu", {
  init() {
    this.el.addEventListener("hovered", this.onHover.bind(this));
    this.el.addEventListener("unhovered", this.onUnhover.bind(this));
    
    // Load saved transform on init
    this.loadTransform();
    
    // Save transform when object menu operations complete
    this.el.addEventListener("object-menu-transform-complete", this.saveTransform.bind(this));
  },

  onHover() {
    if (!window.APP.hubChannel.can("spawn_and_move_media")) {
      this.el.removeAttribute("object-menu-target");
      return;
    }
    
    if (!this.el.hasAttribute("object-menu-target")) {
      this.el.setAttribute("object-menu-target", "");
    }
  },

  onUnhover() {
    if (!this.el.hasAttribute("object-menu-target")) {
      this.el.setAttribute("object-menu-target", "");
    }
  },

  saveTransform() {
    const transform = {
      position: this.el.getAttribute("position"),
      rotation: this.el.getAttribute("rotation"),
      scale: this.el.getAttribute("scale")
    };
    
    localStorage.setItem("dtalk-npc-transform", JSON.stringify(transform));
    console.log("DTalk NPC transform saved:", transform);
  },

  loadTransform() {
    const saved = localStorage.getItem("dtalk-npc-transform");
    if (saved) {
      const transform = JSON.parse(saved);
      this.el.setAttribute("position", transform.position);
      this.el.setAttribute("rotation", transform.rotation);
      this.el.setAttribute("scale", transform.scale);
    }
  },

  remove() {
    this.el.removeEventListener("hovered", this.onHover.bind(this));
    this.el.removeEventListener("unhovered", this.onUnhover.bind(this));
    this.el.removeEventListener("object-menu-transform-complete", this.saveTransform.bind(this));
  }
}); 