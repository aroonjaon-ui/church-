(function () {
  const $ = (id) => document.getElementById(id);
  const OFFICE = "info@greaterlightmission.org";
  const form = $("rf");
  if (!form) return;
  let last = "";

  function read() {
    return {
      name: $("fn").value.trim(), email: $("em").value.trim(), phone: $("ph").value.trim(),
      gender: $("gd").value, dob: $("db").value, area: $("ad").value.trim(),
      type: $("ty").value, heard: $("hw").value,
      interests: [...document.querySelectorAll('input[name=int]:checked')].map((x) => x.value),
      event: $("ev").value, prayer: $("pr2").value.trim()
    };
  }

  function txt(v) {
    return "# Greater Light Mission registration\n\n- Name: " + v.name +
      "\n- Email: " + v.email + "\n- Phone: " + v.phone +
      "\n- Gender: " + (v.gender || "-") + "\n- Date of birth: " + (v.dob || "-") +
      "\n- Area: " + (v.area || "-") + "\n- I am a: " + v.type +
      "\n- Heard about us: " + (v.heard || "-") +
      "\n- Interests: " + (v.interests.join(", ") || "-") +
      "\n- Event: " + (v.event || "-") + "\n- Prayer request: " + (v.prayer || "-") + "\n";
  }

  function ok(v) {
    return v.name.length > 1 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email) &&
      v.phone.replace(/\D/g, "").length >= 7;
  }

  async function submit(e) {
    if (e) e.preventDefault();
    const error = $("re");
    error.textContent = "";
    const v = read();
    if (!v.name || !v.email || !v.phone) {
      error.textContent = "Please fill in your name, email and phone number.";
      return;
    }
    if (!ok(v)) {
      error.textContent = "Please check your email address and phone number.";
      return;
    }
    if (!$("cn").checked) {
      error.textContent = "Please tick the box to agree to be contacted.";
      return;
    }

    error.textContent = "Sending…";
    last = txt(v);
    let sent = false;
    if (window.GLM_FORM_ENDPOINT) {
      try {
        const r = await fetch(window.GLM_FORM_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(v)
        });
        sent = r.ok;
      } catch (x) { /* fall back to email/download */ }
    }
    error.textContent = "";
    $("rmsg").textContent = sent
      ? "Dear " + v.name + ", your registration has been received. We look forward to welcoming you!"
      : "Dear " + v.name + ", your details are ready. To finish, please send them to the church office with the button below (it opens your email app), or download them.";
    const mail = $("rml");
    mail.style.display = sent ? "none" : "inline-block";
    mail.href = "mailto:" + OFFICE + "?subject=" + encodeURIComponent("Registration: " + v.name) +
      "&body=" + encodeURIComponent(last);
    form.hidden = true;
    $("rok").hidden = false;
    window.scrollTo(0, 0);
  }

  form.addEventListener("submit", submit);

  // The button is wired explicitly too, so a tap always submits even if the
  // browser does not fire a native submit (e.g. inside a wrapped card).
  const button = $("rsub");
  if (button) {
    button.type = "button";
    button.addEventListener("click", () => {
      if (form.requestSubmit) form.requestSubmit();
      else submit();
    });
  }

  const dl = $("rdl");
  if (dl) dl.onclick = async () => {
    const fn = "registration.md";
    try {
      const d = window.claude && await claude.use("downloads");
      if (d) await d.save({ filename: fn, data: last });
      else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([last], { type: "text/markdown" }));
        a.download = fn;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
    } catch (x) {}
  };

  const again = $("rnw");
  if (again) again.onclick = () => {
    form.reset();
    form.hidden = false;
    $("rok").hidden = true;
    $("rml").style.display = "inline-block";
  };
})();
