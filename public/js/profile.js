/* Profile page: view/update name, phone and address. */
const alertBox = document.getElementById('alert');
const form = document.getElementById('profile-form');
const val = (id) => document.getElementById(id).value.trim();

function setErrors(errors) {
  document.querySelectorAll('.field-error').forEach((el) => { el.textContent = errors[el.dataset.for] || ''; });
  return Object.keys(errors).length === 0;
}

requireAuth().then((user) => {
  if (!user) return;
  document.getElementById('email').value = user.email;
  document.getElementById('name').value = user.name || '';
  document.getElementById('phone').value = user.phone || '';
  document.getElementById('address').value = user.address || '';
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideAlert(alertBox);
  const errors = {};
  if (val('name').length < 2) errors.name = 'Name must be at least 2 characters';
  if (val('phone') && !/^[6-9]\d{9}$/.test(val('phone'))) errors.phone = 'Enter a valid 10-digit mobile number';
  if (!setErrors(errors)) return;
  try {
    const { user } = await api('/auth/me', { method: 'PUT', body: { name: val('name'), phone: val('phone'), address: val('address') } });
    Auth.saveUser(user);
    renderNavbar();
    showAlert(alertBox, 'Profile updated successfully', 'success');
  } catch (err) { showAlert(alertBox, err.message); }
});
