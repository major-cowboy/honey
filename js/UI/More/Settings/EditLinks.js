import App from "../../../App";
import * as EVENTS from "./events";

export default class EditLinks {
	constructor() {
		this.app = new App();
		this.config = this.app.config;
		this.editable = false;
	}

	init() {
		this.initEditLinksUI();
	}

	initEditLinksUI() {
		let settingsDiv = document.querySelector("#settings");

		// Add an "Edit Mode" toggle at the top
		let editToggle = document.createElement("div");
		editToggle.classList.add("setting", "pointer");
		editToggle.innerHTML = `
			<i>edit_note</i>
			<div class="text">
				<div class="name">Edit Links</div>
				<div class="desc">Click to enable editing of services and links</div>
			</div>
			<div class="switch"></div>`;

		let updateEditToggleState = () => {
			if (this.editable) {
				editToggle.classList.add("checked");
			} else {
				editToggle.classList.remove("checked");
			}
		};

		let enableEditMode = () => {
			if (!this.editable) {
				this.editable = true;
				updateEditToggleState();
				this.renderEditTable();
			} else {
				this.saveAndExitEditMode();
			}
		};

		editToggle.addEventListener("click", enableEditMode);
		updateEditToggleState();

		// Insert the toggle before the first existing setting
		let firstSetting = settingsDiv.querySelector(".setting");
		if (firstSetting) {
			settingsDiv.insertBefore(editToggle, firstSetting);
		} else {
			settingsDiv.appendChild(editToggle);
		}
	}

	renderEditTable() {
		let settingsDiv = document.querySelector("#settings");

		// Remove any existing edit table
		let existing = settingsDiv.querySelector("#edit-links-container");
		if (existing) existing.remove();

		// Remove the edit toggle and its container from DOM to rebuild
		let editToggle = settingsDiv.querySelector(".setting");
		let saveBtn = settingsDiv.querySelector("#edit-save-btn");
		if (editToggle) editToggle.remove();
		if (saveBtn) saveBtn.remove();

		// Container
		let container = document.createElement("div");
		container.id = "edit-links-container";

		// Table wrapper
		let tableWrapper = document.createElement("div");
		tableWrapper.classList.add("edit-table-wrapper");

		// Header
		let header = document.createElement("div");
		header.classList.add("edit-header");
		header.innerHTML = `
			<span class="edit-col-name">Name</span>
			<span class="edit-col-href">URL / Link</span>
			<span class="edit-col-desc">Description</span>
			<span class="edit-col-icon">Icon</span>
			<span class="edit-col-actions">Actions</span>
		`;

		tableWrapper.appendChild(header);

		// Get services
		let services = this.config.getServices();

		if (services.length === 0) {
			let empty = document.createElement("div");
			empty.classList.add("edit-empty");
			empty.textContent = "No services defined yet.";
			tableWrapper.appendChild(empty);
		} else {
			for (let i = 0; i < services.length; i++) {
				let service = services[i];
				let row = this.createServiceRow(i, service);
				tableWrapper.appendChild(row);
			}
		}

		container.appendChild(tableWrapper);

		// Add service button
		let addBtn = document.createElement("div");
		addBtn.classList.add("edit-add-btn", "pointer");
		addBtn.innerHTML = `<i>add_circle</i> Add Service`;
		addBtn.addEventListener("click", () => {
			let idx = this.config.getServices().length;
			let newRow = this.createServiceRow(idx, {
				name: "New Service",
				desc: "Description goes here",
				href: "https://",
				icon: "img/preview/files.png"
			});
			tableWrapper.appendChild(newRow);
		});
		container.appendChild(addBtn);

		settingsDiv.appendChild(container);

		// Save button
		let saveBtnEl = document.createElement("div");
		saveBtnEl.id = "edit-save-btn";
		saveBtnEl.classList.add("edit-save-btn", "pointer");
		saveBtnEl.innerHTML = `<i>save</i> Save Changes`;
		saveBtnEl.addEventListener("click", () => {
			this.saveAndExitEditMode();
		});
		settingsDiv.appendChild(saveBtnEl);
	}

	createServiceRow(index, service) {
		let row = document.createElement("div");
		row.classList.add("edit-row");
		row.dataset.index = index;

		// Name input
		let nameInput = document.createElement("input");
		nameInput.type = "text";
		nameInput.value = service.name || "";
		nameInput.classList.add("edit-input", "edit-name");
		nameInput.placeholder = "Service name";

		// URL input
		let hrefInput = document.createElement("input");
		hrefInput.type = "text";
		hrefInput.value = service.href || "";
		hrefInput.classList.add("edit-input", "edit-href");
		hrefInput.placeholder = "https://example.com";

		// Description input
		let descInput = document.createElement("input");
		descInput.type = "text";
		descInput.value = service.desc || "";
		descInput.classList.add("edit-input", "edit-desc");
		descInput.placeholder = "Short description";

		// Icon input
		let iconInput = document.createElement("input");
		iconInput.type = "text";
		iconInput.value = service.icon || "";
		iconInput.classList.add("edit-input", "edit-icon");
		iconInput.placeholder = "img/preview/files.png";

		row.appendChild(nameInput);
		row.appendChild(hrefInput);
		row.appendChild(descInput);
		row.appendChild(iconInput);

		// Delete button
		let deleteBtn = document.createElement("div");
		deleteBtn.classList.add("edit-delete-btn", "pointer");
		deleteBtn.innerHTML = `<i>delete</i>`;
		deleteBtn.addEventListener("click", () => {
			let confirmed = confirm("Delete this service?");
			if (confirmed) {
				row.remove();
			}
		});
		row.appendChild(deleteBtn);

		return row;
	}

	saveAndExitEditMode() {
		let container = document.querySelector("#edit-links-container");
		if (!container) return;

		let rows = container.querySelectorAll(".edit-row");
		let services = [];

		for (let row of rows) {
			let nameInput = row.querySelector(".edit-name");
			let hrefInput = row.querySelector(".edit-href");
			let descInput = row.querySelector(".edit-desc");
			let iconInput = row.querySelector(".edit-icon");

			let name = nameInput.value.trim();
			let href = hrefInput.value.trim();
			let desc = descInput.value.trim();
			let icon = iconInput.value.trim();

			if (name && href) {
				services.push({
					name: name,
					desc: desc,
					href: href,
					icon: icon
				});
			}
		}

		// Update the config object
		this.config.config.services = services;

		// Save to config.json via browser fetch (PUT request to the GitHub file)
		this.saveConfig(services).then(() => {
			// Reload the page to reflect changes
			location.reload();
		}).catch((err) => {
			// If we can't save (no API access), warn the user
			console.error("Failed to save config:", err);
			alert("⚠️ Could not save config.json automatically.\n\nTo save manually:\n1. Edit the config/config.json file directly on your server\n2. Or copy this JSON and paste it into config/config.json:\n\n" + JSON.stringify({
				ui: this.config.config.ui,
				services: services
			}, null, 2));
		});
	}

	saveConfig(services) {
		// Read current config to preserve UI settings
		let ui = { ...this.config.config.ui };

		let fullConfig = {
			ui: ui,
			services: services
		};

		// Try to save by writing the config via XHR to the server
		// This works when honey is served from the same origin
		return new Promise((resolve, reject) => {
			let xhr = new XMLHttpRequest();
			xhr.open("PUT", "config/config.json");
			xhr.setRequestHeader("Content-Type", "application/json");
			xhr.onload = function() {
				if (xhr.status >= 200 && xhr.status < 400) {
					resolve(xhr.responseText);
				} else {
					// If PUT fails, try to download the file for manual save
					reject(new Error(`HTTP ${xhr.status}: ${xhr.responseText}`));
				}
			};
			xhr.onerror = function() {
				reject(new Error("Network error - cannot reach server"));
			};
			xhr.send(JSON.stringify(fullConfig, null, 2));
		});
	}
}
