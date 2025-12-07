// app.js - Responsive HRM Pro v3.0

const STORAGE_KEY = 'hrm_employees_v3';
const THEME_KEY = 'hrm_theme_v3';

let employees = [];
let reviews = []; // Stored as { employeeId: 'e1', rating: 4, timestamp: ... }
let editingId = null;
let selectedBonusIndex = null;
let deptChart = null;

// DOM
const navBtns = document.querySelectorAll('.nav-btn');
const pages = document.querySelectorAll('.page');
const pageTitle = document.getElementById('pageTitle');
const toasts = document.getElementById('toasts');

const totalStaffEl = document.getElementById('totalStaff');
const totalPayrollEl = document.getElementById('totalPayroll');
const avgRatingEl = document.getElementById('avgRating');
const deptChartCtx = document.getElementById('deptChart');

const employeeListEl = document.getElementById('employeeList');
const performanceEmployeeListEl = document.getElementById('performanceEmployeeList');
const auditLogEl = document.getElementById('auditLog');

const modal = document.getElementById('modal');
const closeModal = document.getElementById('closeModal');
const employeeForm = document.getElementById('employeeForm');
const addTalentBtn = document.getElementById('addTalentBtn'); 

const nameInput = document.getElementById('name');
const departmentInput = document.getElementById('department');
const roleInput = document.getElementById('role');
const emailInput = document.getElementById('email');
const salaryInput = document.getElementById('salary');
// Removed ratingInput as it's no longer used in this form
const taxAmountEl = document.getElementById('taxAmount');

const bonusModal = document.getElementById('bonusModal');
const bonusAmountInput = document.getElementById('bonusAmount');
const saveBonusBtn = document.getElementById('saveBonus');

const profileModal = document.getElementById('profileModal');
const profileInfoEl = document.getElementById('profileInfo');

const reviewModal = document.getElementById('reviewModal');
const addReviewBtn = document.getElementById('addReviewBtn');
const reviewEmployeeSelect = document.getElementById('reviewEmployeeSelect');
const reviewRatingInput = document.getElementById('reviewRating');
const saveReviewBtn = document.getElementById('saveReview');
const reviewListEl = document.getElementById('reviewList');

const viewDataBtn = document.getElementById('viewDataBtn');
const exportCsvBtn = document.getElementById('exportCsvBtn');
const reportWrapper = document.getElementById('reportWrapper');
const reportTableBody = document.querySelector('#reportTable tbody');

const deptFilter = document.getElementById('deptFilter');

const themeToggle = document.getElementById('themeToggle');
const themeLabel = document.getElementById('themeLabel');

const burger = document.getElementById('burger');
const sidebar = document.getElementById('sidebar');

// ---------- persistence ----------
function save(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify({employees,reviews}));
}
function load(){
  const raw = localStorage.getItem(STORAGE_KEY);
  if(raw) {
    const parsed = JSON.parse(raw);
    employees = parsed.employees || [];
    reviews = parsed.reviews || [];
  } else {
    // seed demo
    employees = [
      // Rating removed from initial employee object
      { id:'e1', name:'Alice Khan', department:'IT', role:'Frontend Dev', salary:7000, email:'alice@example.com', bonus:0 },
      { id:'e2', name:'Babu Rahman', department:'Sales', role:'Sales Rep', salary:5000, email:'babu@example.com', bonus:0 }
    ];
    // Reviews are now stored by employeeId
    reviews = [
        { employeeId:'e1', rating:4, timestamp: Date.now() - 100000 },
        { employeeId:'e2', rating:3, timestamp: Date.now() - 50000 }
    ];
    save();
  }
}

// ---------- theme ----------
function initTheme(){
  const t = localStorage.getItem(THEME_KEY) || 'light';
  document.body.classList.toggle('light', t==='light');
  themeToggle.checked = t==='dark' ? false : true; // checked => light
  themeLabel.textContent = t==='light' ? 'Light Mode' : 'Dark Mode';
}
themeToggle.addEventListener('change', ()=>{
  const isLight = themeToggle.checked;
  document.body.classList.toggle('light', isLight);
  localStorage.setItem(THEME_KEY, isLight ? 'light' : 'dark');
  themeLabel.textContent = isLight ? 'Light Mode' : 'Dark Mode';
});

// ---------- toasts ----------
function showToast(msg, type='success', ms=2500){
  const t = document.createElement('div');
  t.className = 'toast ' + (type==='error' ? 'error' : 'success');
  t.textContent = msg;
  toasts.appendChild(t);
  setTimeout(()=> t.remove(), ms + 400);
}

// ---------- navigation ----------
const pageSubtitle = document.getElementById('pageSubtitle');

navBtns.forEach(b=>{
  b.addEventListener('click', ()=> {
    navBtns.forEach(x=>x.classList.remove('active'));
    b.classList.add('active');
    const pg = b.dataset.page;
    pages.forEach(p=> p.id === pg ? p.classList.add('active') : p.classList.remove('active'));
    pageTitle.textContent = b.textContent;

    if(pageSubtitle){
      if(pg === 'employees'){
        pageSubtitle.textContent = 'Manage team, bonuses and profiles';
      } else if (pg === 'performance') {
        pageSubtitle.textContent = 'Track and manage team performance reviews.';
        renderPerformanceList(); // Render employee list on performance page load
      } else {
        pageSubtitle.textContent = 'Live system metrics, analytics, and audit logs.';
      }
    }
  });
});

// burger for mobile
burger.addEventListener('click', ()=> sidebar.classList.toggle('collapsed'));

// Helper: Calculate average rating for an employee
function getEmployeeAvgRating(employeeId) {
    const empReviews = reviews.filter(r => r.employeeId === employeeId);
    if (empReviews.length === 0) return 0;
    const sum = empReviews.reduce((acc, r) => acc + Number(r.rating), 0);
    return (sum / empReviews.length).toFixed(2);
}

// ---------- render Employees page (Filtered list) ----------
function renderEmployees(){
  const dept = deptFilter.value;
  const filtered = employees.filter(e=>{
    const mDept = !dept || e.department === dept;
    return mDept;
  });

  employeeListEl.innerHTML = '';
  if(!filtered.length){
    employeeListEl.innerHTML = `<div class="card glass"><p style="color:var(--muted)">No employees found</p></div>`;
    return;
  }

  filtered.forEach((emp, idx)=>{
    const avgRating = getEmployeeAvgRating(emp.id);
    const div = document.createElement('div');
    div.className = 'emp-card glass';
    div.innerHTML = `
      <div class="emp-top">
        <div>
          <div style="font-weight:700">${emp.name}</div>
          <div style="color:var(--muted);font-size:13px">${emp.role} • ${emp.department}</div>
        </div>
        <div style="text-align:right">
          <div style="font-weight:700">$${Number(emp.salary).toLocaleString()}</div>
          <div style="font-size:12px;color:var(--muted)">Avg. Rating: ${avgRating}</div>
        </div>
      </div>
      <div style="margin-top:8px;color:var(--muted);font-size:13px">${emp.email}</div>
      <div class="emp-actions" style="margin-top:10px">
        <button class="primary" data-action="profile" data-idx="${employees.indexOf(emp)}">Profile</button>
        <button data-action="bonus" data-idx="${employees.indexOf(emp)}">Bonus</button>
        <button data-action="edit" data-idx="${employees.indexOf(emp)}">Edit</button>
        <button data-action="delete" data-idx="${employees.indexOf(emp)}" class="danger">Delete</button>
      </div>
    `;
    // event delegation
    div.querySelectorAll('button').forEach(btn=>{
      btn.addEventListener('click', (ev)=>{
        const action = btn.getAttribute('data-action');
        // Use global index of employee to ensure correct reference when filtering is active
        const index = Number(btn.getAttribute('data-idx')); 
        if(action === 'profile') openProfile(index);
        if(action === 'bonus') openBonus(index);
        if(action === 'edit') openEdit(index);
        if(action === 'delete') removeEmployee(index);
      });
    });
    employeeListEl.appendChild(div);
  });
}

// ---------- render Performance page (All employees) ----------
function renderPerformanceList() {
    performanceEmployeeListEl.innerHTML = '';
    employees.forEach(emp => {
        const avgRating = getEmployeeAvgRating(emp.id);
        const div = document.createElement('div');
        div.className = 'emp-card glass';
        div.innerHTML = `
            <div class="emp-top">
                <div>
                    <div style="font-weight:700">${emp.name}</div>
                    <div style="color:var(--muted);font-size:13px">${emp.role} • ${emp.department}</div>
                </div>
                <div style="text-align:right">
                    <div style="font-weight:700">Avg. Rating: ${avgRating}</div>
                    <div style="font-size:12px;color:var(--muted)">${reviews.filter(r => r.employeeId === emp.id).length} Reviews</div>
                </div>
            </div>
        `;
        performanceEmployeeListEl.appendChild(div);
    });
}

function renderAudit(){
  auditLogEl.innerHTML = '';
  const logs = JSON.parse(localStorage.getItem('hrm_audit')||'[]');
  logs.slice().reverse().forEach(l=>{
    const li = document.createElement('li');
    li.textContent = l;
    li.style.color = 'var(--muted)';
    li.style.fontSize = '13px';
    li.style.marginBottom = '8px';
    auditLogEl.appendChild(li);
  });
}

// Add an audit entry (stores to localStorage and refreshes the audit list)
function addAudit(text){
  try{
    const logs = JSON.parse(localStorage.getItem('hrm_audit')||'[]');
    logs.push(`${new Date().toLocaleString()} - ${text}`);
    localStorage.setItem('hrm_audit', JSON.stringify(logs));
    renderAudit();
  } catch(e){
    console.error('Failed to add audit log', e);
  }
}

function updateStats(){
  totalStaffEl.textContent = employees.length;
  const payroll = employees.reduce((s,e)=> s + Number(e.salary || 0) + Number(e.bonus || 0),0);
  totalPayrollEl.textContent = `$${payroll.toLocaleString()}`;
  
  // Calculate overall average rating from all reviews
  const avg = reviews.length ? (reviews.reduce((s,r)=> s + Number(r.rating),0)/reviews.length) : 0;
  avgRatingEl.textContent = avg ? avg.toFixed(2) : '0';
}

// ---------- chart ----------
function renderChart(){
  const dist = employees.reduce((acc,e)=>{
    acc[e.department] = (acc[e.department]||0) + 1;
    return acc;
  }, {});
  const labels = Object.keys(dist);
  const data = Object.values(dist);

  if(deptChart){
    deptChart.data.labels = labels;
    deptChart.data.datasets[0].data = data;
    deptChart.update();
  } else {
    deptChart = new Chart(deptChartCtx.getContext('2d'), {
      type:'doughnut',
      data:{ labels, datasets:[{ data }]},
      options:{ maintainAspectRatio:false, plugins:{legend:{position:'bottom'}}}
    });
  }
}

// ---------- CRUD - Employee ----------

addTalentBtn.addEventListener('click', ()=> openAddModal());

function openAddModal(){
  editingId = null;
  document.getElementById('modalTitle').textContent = 'Add Employee';
  employeeForm.reset();
  document.getElementById('employeeId').value = '';
  taxAmountEl.textContent = '0.00';
  modal.classList.remove('hidden');
}
closeModal.addEventListener('click', ()=> modal.classList.add('hidden'));
document.getElementById('cancelBtn').addEventListener('click', ()=> modal.classList.add('hidden'));

salaryInput.addEventListener('input', e => { const v = Number(e.target.value)||0; taxAmountEl.textContent = (v*0.15).toFixed(2); });

employeeForm.addEventListener('submit', e=>{
  e.preventDefault();
  const id = document.getElementById('employeeId').value;
  const obj = {
    id: id || 'emp_' + Date.now().toString(36),
    name: nameInput.value.trim(),
    department: departmentInput.value,
    role: roleInput.value.trim(),
    email: emailInput.value.trim().toLowerCase(),
    salary: Number(salaryInput.value)||0,
    // rating is removed from initial employee object
    bonus: 0
  };

  // unique email check
  const exists = employees.some(em => em.email === obj.email && em.id !== obj.id);
  if(exists){ showToast('Email already exists', 'error'); return; }

  if(editingId){
    const idx = employees.findIndex(x=>x.id === editingId);
    if(idx>-1){
      obj.bonus = employees[idx].bonus || 0;
      employees[idx] = obj;
      addAudit(`Updated record for ${obj.name}`);
      showToast('Employee updated');
    }
  } else {
    employees.push(obj);
    addAudit(`Hired ${obj.name}`);
    showToast('Employee added');
  }

  save();
  modal.classList.add('hidden');
  renderEmployees();
  updateStats();
  renderChart();
});

function openEdit(index){
  const emp = employees[index];
  editingId = emp.id;
  document.getElementById('modalTitle').textContent = 'Edit Employee';
  document.getElementById('employeeId').value = emp.id;
  nameInput.value = emp.name;
  departmentInput.value = emp.department;
  roleInput.value = emp.role;
  emailInput.value = emp.email;
  salaryInput.value = emp.salary;
  // ratingInput is no longer used
  taxAmountEl.textContent = (emp.salary * 0.15).toFixed(2);
  modal.classList.remove('hidden');
}

function removeEmployee(index){
  if(!confirm('Delete employee?')) return;
  const emp = employees.splice(index,1)[0];
  // Also remove their reviews
  reviews = reviews.filter(r => r.employeeId !== emp.id);

  addAudit(`Terminated ${emp.name}`);
  save();
  renderEmployees();
  renderPerformanceList();
  updateStats();
  renderChart();
  showToast('Employee removed');
}

// ---------- PROFILE ----------
function openProfile(index){
  const e = employees[index];
  const avgRating = getEmployeeAvgRating(e.id);
  profileInfoEl.innerHTML = `
    <p><b>Name:</b> ${e.name}</p>
    <p><b>Dept:</b> ${e.department}</p>
    <p><b>Role:</b> ${e.role}</p>
    <p><b>Email:</b> ${e.email}</p>
    <p><b>Salary:</b> $${e.salary.toLocaleString()}</p>
    <p><b>Bonus:</b> $${(e.bonus||0).toLocaleString()}</p>
    <p><b>Avg. Rating:</b> ${avgRating}</p>
  `;
  profileModal.classList.remove('hidden');
}
function closeProfile(){ profileModal.classList.add('hidden'); }
window.closeProfile = closeProfile;

// ---------- BONUS ----------
function openBonus(index){
  selectedBonusIndex = index;
  bonusModal.classList.remove('hidden');
}
function closeBonus(){ bonusModal.classList.add('hidden'); }
window.closeBonus = closeBonus;
saveBonusBtn.addEventListener('click', ()=>{
  const amt = Number(bonusAmountInput.value)||0;
  if(!selectedBonusIndex && selectedBonusIndex!==0) { showToast('Select employee', 'error'); return; }
  employees[selectedBonusIndex].bonus = (Number(employees[selectedBonusIndex].bonus) || 0) + amt;
  save();
  renderEmployees();
  updateStats();
  addAudit(`Added bonus $${amt} to ${employees[selectedBonusIndex].name}`);
  closeBonus();
  showToast('Bonus added');
});

// ---------- REVIEWS ----------
addReviewBtn.addEventListener('click', ()=> {
    // Populate the dropdown before opening the modal
    reviewEmployeeSelect.innerHTML = '<option value="">Select Employee</option>';
    employees.forEach(emp => {
        const option = document.createElement('option');
        option.value = emp.id;
        option.textContent = emp.name + ' (' + emp.department + ')';
        reviewEmployeeSelect.appendChild(option);
    });
    reviewModal.classList.remove('hidden');
});

window.closeReview = ()=> reviewModal.classList.add('hidden');

saveReviewBtn.addEventListener('click', ()=>{
  const employeeId = reviewEmployeeSelect.value;
  const rating = Number(reviewRatingInput.value);
  
  if(!employeeId || !rating){ showToast('Please select employee and rating', 'error'); return; }
  
  const emp = employees.find(e => e.id === employeeId);
  if (!emp) { showToast('Employee not found', 'error'); return; }

  reviews.push({ employeeId, rating, timestamp: Date.now() });
  save();
  renderReviews();
  renderEmployees(); // Update employee list for new rating
  renderPerformanceList(); // Update performance list for new rating
  updateStats();
  addAudit(`Review added for ${emp.name} (Rating: ${rating})`);
  reviewModal.classList.add('hidden');
  reviewEmployeeSelect.value = ''; // Reset form
  reviewRatingInput.value = ''; 
  showToast('Review saved');
});

function renderReviews(){
  reviewListEl.innerHTML = '';
  // Sort reviews by timestamp descending (most recent first)
  reviews.sort((a,b) => b.timestamp - a.timestamp).forEach(r=>{
    const emp = employees.find(e => e.id === r.employeeId);
    if (!emp) return; // Skip if employee doesn't exist

    let ratingStars = '★'.repeat(r.rating);

    const li = document.createElement('li');
    li.style.padding = '8px 0';
    li.style.borderBottom = '1px dashed var(--glass-border)';

    li.innerHTML = `
        <div style="font-weight: 600;">${emp.name}</div>
        <div style="color: var(--muted); font-size: 14px;">${ratingStars} (${r.rating}/5)</div>
        <div style="color: var(--muted); font-size: 12px; margin-top: 4px;">Reviewed: ${new Date(r.timestamp).toLocaleDateString()}</div>
    `;
    reviewListEl.appendChild(li);
  });
}

// ---------- REPORTS ----------
viewDataBtn.addEventListener('click', ()=>{
  reportWrapper.classList.remove('hidden');
  reportTableBody.innerHTML = '';
  employees.forEach(e=>{
    const avgRating = getEmployeeAvgRating(e.id);
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${e.name}</td><td>${e.department}</td><td>$${e.salary.toLocaleString()}</td><td>Avg. Rating: ${avgRating}</td>`;
    reportTableBody.appendChild(tr);
  });
});
exportCsvBtn.addEventListener('click', ()=>{
  let csv = 'Name,Dept,Salary,Avg.Rating,Status\n';
  employees.forEach(e => {
    const avgRating = getEmployeeAvgRating(e.id);
    csv += `${e.name},${e.department},${e.salary},${avgRating},${e.salary>0?'Active':'Inactive'}\n`;
  });
  const blob = new Blob([csv], {type:'text/csv'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'employees_report.csv';
  a.click();
  showToast('CSV exported');
});

// ---------- search & filter ----------
deptFilter.addEventListener('change', renderEmployees);

// ---------- helpers (Internal toast function kept for completion) ----------
function showToastInternal(msg, type='success'){
  const t = document.createElement('div');
  t.className = 'toast ' + (type==='error' ? 'error' : 'success');
  t.textContent = msg;
  toasts.appendChild(t);
  setTimeout(()=> t.remove(), 2600);
}

// ---------- init ----------
function boot(){
  load();
  initTheme();
  renderEmployees();
  renderReviews();
  renderAudit();
  updateStats();
  renderChart();
  // No need to call renderPerformanceList here, it's called on nav click
}
boot();