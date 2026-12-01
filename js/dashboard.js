/* Dashboard: only reachable with a valid session. */

const API_URL = "https://lockedin-sql.onrender.com/api/tasks";
let user = currentUser();

if (!user) {
  flash("Log in to open your dashboard.");
  location.replace("index.html");
}

let filter = "all",
  editingId = null;
let tasks = [];

/* AUTHORISATION */
function guard() {
  user = currentUser();

  if (!user) {
    flash("Session expired. Log in again.");
    location.replace("index.html");
    return false;
  }

  return true;
}

/* API REQUEST */
async function apiRequest(url, method = "GET", body = null) {
  const token = localStorage.getItem("lockedin_token");

  const options = {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  };

  if (body) options.body = JSON.stringify(body);

  const response = await fetch(url, options);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong");
  }

  return data;
}

/* FETCH TASKS FROM MYSQL */
async function loadTasks() {
  if (!guard()) return;

  try {
    tasks = await apiRequest(API_URL);
    render();
  } catch (error) {
    console.error(error);
    toast("Unable to load tasks");
  }
}

/* ADD TASK */
async function addTask(title, desc, pri) {
  if (!guard()) return;

  try {
    await apiRequest(API_URL, "POST", {
      title,
      description: desc,
      priority: pri,
    });

    await loadTasks();
    toast("Task added");
  } catch (error) {
    console.error(error);
    toast(error.message);
  }
}

/* UPDATE TASK */
async function updateTask(id, values) {
  if (!guard()) return;

  try {
    await apiRequest(`${API_URL}/${id}`, "PUT", {
      title: values.title,
      description: values.desc,
      priority: values.pri,
      completed: values.done,
    });

    await loadTasks();
    toast("Task updated");
  } catch (error) {
    console.error(error);
    toast(error.message);
  }
}

/* TOGGLE TASK */
async function toggleTask(id) {
  const task = tasks.find((t) => t.id == id);
  if (!task) return;

  await updateTask(id, {
    title: task.title,
    desc: task.description || "",
    pri: task.priority || "med",
    done: !task.completed,
  });
}

/* DELETE TASK */
async function deleteTask(id) {
  if (!guard()) return;

  try {
    await apiRequest(`${API_URL}/${id}`, "DELETE");
    await loadTasks();
    toast("Task deleted");
  } catch (error) {
    console.error(error);
    toast(error.message);
  }
}

/* DASHBOARD */
$("#hello").textContent = user.name;

$("#logout").onclick = () => {
  localStorage.removeItem(KEYS.session);
  localStorage.removeItem("lockedin_token");
  flash("Logged out. See you soon!");
  location.replace("index.html");
};

/* ADD TASK FORM */
$("#taskForm").onsubmit = async (e) => {
  e.preventDefault();

  const title = $("#tTitle").value.trim();
  const desc = $("#tDesc").value.trim();
  const pri = $("#tPri").value;

  if (!title) return;

  await addTask(title, desc, pri);

  e.target.reset();
  $("#tPri").value = "med";
  $("#tTitle").focus();
};

/* RENDER */
function render() {
  if (!guard()) return;

  const all = tasks;
  const q = $("#search").value.toLowerCase();

  const done = all.filter((t) => t.completed).length;
  const pct = all.length ? Math.round((done / all.length) * 100) : 0;

  $("#sAll").textContent = all.length;
  $("#sDone").textContent = done;
  $("#sOpen").textContent = all.length - done;

  $("#pct").textContent = pct + "%";
  $("#fill").style.width = pct + "%";

  $("#pmsg").textContent = !all.length
    ? "Add a task to start your streak."
    : pct === 100
      ? "Everything done. You ate that."
      : `${all.length - done} left. Keep going.`;

  const shown = all.filter(
    (t) =>
      (filter === "all" || (filter === "done") === t.completed) &&
      (t.title + (t.description || "")).toLowerCase().includes(q),
  );

  const ul = $("#list");
  ul.innerHTML = "";

  shown.forEach((t) => {
    const li = document.createElement("li");

    li.className = `task tilt ${t.priority || "med"}${t.completed ? " done" : ""}`;

    li.innerHTML = `
      <input type="checkbox" class="check" aria-label="Mark done">
      <div>
        <h3></h3>
        <p></p>
        <small></small>
      </div>
      <div class="acts">
        <button class="btn ghost" data-a="edit">Edit</button>
        <button class="btn" data-a="del">Delete</button>
      </div>
    `;

    li.querySelector("h3").textContent = t.title;
    li.querySelector("p").textContent = t.description || "";

    li.querySelector("small").textContent =
      { low: "Chill", med: "Normal", high: "Urgent" }[t.priority || "med"] +
      " · " +
      new Date(t.created_at).toLocaleDateString();

    const cb = li.querySelector(".check");
    cb.checked = !!t.completed;
    cb.onchange = () => toggleTask(t.id);

    li.querySelector("[data-a=del]").onclick = () =>
      confirm("Delete this task?") && deleteTask(t.id);

    li.querySelector("[data-a=edit]").onclick = () => {
      editingId = t.id;

      $("#eTitle").value = t.title;
      $("#eDesc").value = t.description || "";
      $("#ePri").value = t.priority || "med";

      $("#editDlg").showModal();
    };

    ul.append(li);
  });

  $("#empty").hidden = shown.length > 0;
}

/* FILTERS */
document.querySelectorAll(".chip").forEach((c) => {
  c.onclick = () => {
    filter = c.dataset.f;

    document
      .querySelectorAll(".chip")
      .forEach((x) => x.classList.toggle("on", x === c));

    render();
  };
});

/* SEARCH */
$("#search").oninput = render;

/* EDIT FORM */
$("#editForm").onsubmit = async (e) => {
  e.preventDefault();

  await updateTask(editingId, {
    title: $("#eTitle").value.trim(),
    desc: $("#eDesc").value.trim(),
    pri: $("#ePri").value,
  });

  $("#editDlg").close();
};

/* CANCEL EDIT */
$("#eCancel").onclick = () => $("#editDlg").close();

/* INITIAL LOAD */
if (user) loadTasks();
