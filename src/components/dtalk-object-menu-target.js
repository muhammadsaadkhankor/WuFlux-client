AFRAME.registerComponent("dtalk-object-menu-target", {
  init() {
    // This component will add the required bitECS components
    this.el.addEventListener("object3dset", () => {
      this.addBitECSComponents();
    });
    
    // If object3D already exists, add components immediately
    if (this.el.object3D) {
      this.addBitECSComponents();
    }
    
    // Load saved transform
    this.loadTransform();
  },

  addBitECSComponents() {
    // Wait for the world to be ready
    if (!window.APP || !window.APP.world) {
      setTimeout(() => this.addBitECSComponents(), 100);
      return;
    }

    const world = window.APP.world;
    const eid = this.el.eid;
    
    if (!eid) {
      console.warn("DTalk NPC: No entity ID found");
      return;
    }

    // Import required components
    const { 
      addComponent, 
      hasComponent 
    } = require("bitecs");
    
    const { 
      ObjectMenuTarget, 
      Deletable, 
      Inspectable,
      HoveredRemoteRight 
    } = require("../bit-components");

    // Add required components for object menu
    if (!hasComponent(world, ObjectMenuTarget, eid)) {
      addComponent(world, ObjectMenuTarget, eid);
      console.log("DTalk NPC: Added ObjectMenuTarget component");
    }
    
    if (!hasComponent(world, Deletable, eid)) {
      addComponent(world, Deletable, eid);
      console.log("DTalk NPC: Added Deletable component");
    }
    
    if (!hasComponent(world, Inspectable, eid)) {
      addComponent(world, Inspectable, eid);
      console.log("DTalk NPC: Added Inspectable component");
    }

    console.log("DTalk NPC: bitECS components added successfully");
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
      console.log("DTalk NPC transform loaded:", transform);
    }
  },

  remove() {
    // Clean up when component is removed
    if (window.APP && window.APP.world && this.el.eid) {
      const { removeComponent, hasComponent } = require("bitecs");
      const { ObjectMenuTarget, Deletable } = require("../bit-components");
      const world = window.APP.world;
      const eid = this.el.eid;

      if (hasComponent(world, ObjectMenuTarget, eid)) {
        removeComponent(world, ObjectMenuTarget, eid);
      }
      if (hasComponent(world, Deletable, eid)) {
        removeComponent(world, Deletable, eid);
      }
    }
  }
});