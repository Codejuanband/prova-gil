const STORAGE_KEY = "atividades_v1";
const TIPOS = ["Acadêmica", "Doméstica", "Física", "Lazer/Recreativa"];

const form = document.getElementById("form-todo");
const descricaoInput = document.getElementById("descricao");
const tipoInput = document.getElementById("tipo");
const dataInput = document.getElementById("data");
const filtroTipo = document.getElementById("filtro-tipo");
const filtroOpen = document.getElementById("filtro-open");
const filtroFinished = document.getElementById("filtro-finished");
const tbody = document.getElementById("tbody-atividades");

const totalOpen = document.getElementById("total-open");
const totalFinished = document.getElementById("total-finished");
const totalAll = document.getElementById("total-all");

let atividades = [];
let chartsReady = false;
const TRASH_ICON_SRC = "file:///C:/Users/Pichau/Documents/felizitos/mafia/trash.png";

function getTodayISO() {
    return new Date().toISOString().split("T")[0];
}

function loadData() {
    const raw = localStorage.getItem(STORAGE_KEY);
    atividades = raw ? JSON.parse(raw) : [];
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(atividades));
}

function formatDate(isoDate) {
    const [year, month, day] = isoDate.split("-");
    return `${day}/${month}/${year}`;
}

function getFilteredTasks() {
    const selectedType = filtroTipo.value;
    const showOpen = filtroOpen.checked;
    const showFinished = filtroFinished.checked;

    return atividades
        .filter((item) => selectedType === "Todos" || item.tipo === selectedType)
        .filter((item) => (showOpen && !item.finalizada) || (showFinished && item.finalizada));
}

function renderTable() {
    const filtradas = getFilteredTasks();

    tbody.innerHTML = filtradas.map((item) => `
        <tr class="${item.finalizada ? "todo-finished" : ""}">
            <td class="text-table">${item.descricao}</td>
            <td class="text-table">${item.tipo}</td>
            <td class="text-table">${formatDate(item.data)}</td>
            <td class="text-center">
                <div class="action-cell">
                    <input
                        class="check-table"
                        type="checkbox"
                        data-action="toggle-finish"
                        data-id="${item.id}"
                        ${item.finalizada ? "checked" : ""}
                        title="Finalizar atividade"
                    >
                    <button class="button-remove-icon" data-action="remove" data-id="${item.id}" title="Remover atividade">
                        <img src="${TRASH_ICON_SRC}" alt="Remover" class="trash-icon">
                    </button>
                </div>
            </td>
        </tr>
    `).join("");

    if (!filtradas.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" class="text-table text-center">Nenhuma atividade encontrada.</td>
            </tr>
        `;
    }
}

function renderPanel() {
    // Uso obrigatório de reduce para totais da avaliação.
    const resumo = atividades.reduce((acc, item) => {
        acc.total += 1;
        if (item.finalizada) acc.finalizadas += 1;
        else acc.pendentes += 1;
        return acc;
    }, { pendentes: 0, finalizadas: 0, total: 0 });

    totalOpen.textContent = resumo.pendentes;
    totalFinished.textContent = resumo.finalizadas;
    totalAll.textContent = resumo.total;
}

function renderChart() {
    if (!chartsReady || typeof google === "undefined" || !google.visualization) return;

    const countsByType = TIPOS.map((tipo) => {
        const count = atividades.filter((item) => item.tipo === tipo).length;
        return [tipo, count];
    });

    const data = google.visualization.arrayToDataTable([
        ["Tipo", "Quantidade"],
        ...countsByType
    ]);

    const options = {
        legend: { position: "none" },
        colors: ["blueviolet"],
        chartArea: { width: "80%", height: "65%" },
        hAxis: { textStyle: { fontSize: 10 } },
        vAxis: { minValue: 0 }
    };

    const chart = new google.visualization.ColumnChart(document.getElementById("chart-atividades"));
    chart.draw(data, options);
}

function refreshUI() {
    renderPanel();
    renderTable();
    renderChart();
}

function addTask(event) {
    event.preventDefault();
    event.stopPropagation();

    const descricao = descricaoInput.value.trim();
    const tipo = tipoInput.value;
    const data = dataInput.value;

    if (!descricao || !tipo || !data) return;

    const today = getTodayISO();
    if (data < today) {
        alert("A data da atividade não pode ser anterior ao dia de hoje.");
        return;
    }

    atividades.push({
        id: Date.now().toString(),
        descricao,
        tipo,
        data,
        finalizada: false
    });

    saveData();
    form.reset();
    dataInput.min = today;
    refreshUI();
}

function onTableClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    if (action === "remove") {
        // Uso obrigatório de filter para remoção da avaliação.
        atividades = atividades.filter((item) => item.id !== id);
    }

    saveData();
    refreshUI();
}

function onTableChange(event) {
    const checkbox = event.target.closest('input[data-action="toggle-finish"]');
    if (!checkbox) return;

    const id = checkbox.dataset.id;
    const isChecked = checkbox.checked;

    atividades = atividades.map((item) =>
        item.id === id ? { ...item, finalizada: isChecked } : item
    );

    saveData();
    refreshUI();
}

function boot() {
    dataInput.min = getTodayISO();
    loadData();
    refreshUI();
}

form.addEventListener("submit", addTask);
tbody.addEventListener("click", onTableClick);
tbody.addEventListener("change", onTableChange);
filtroTipo.addEventListener("change", renderTable);
filtroOpen.addEventListener("change", renderTable);
filtroFinished.addEventListener("change", renderTable);
window.addEventListener("resize", renderChart);
window.addEventListener("load", boot);

google.charts.load("current", { packages: ["corechart", "bar"] });
google.charts.setOnLoadCallback(() => {
    chartsReady = true;
    renderChart();
});
