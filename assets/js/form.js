const form=document.querySelector("[data-contact-form]");
if(form){
  const rules={
    name:value=>value.length>=2&&value.length<=50&&/^[A-Za-zА-Яа-яІіЇїЄєҐґ'\-\s]+$/u.test(value),
    email:value=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(value),
    phone:value=>{const digits=value.replace(/\D/g,"");return digits.length===12&&digits.startsWith("380")},
    message:value=>value.length>=10&&value.length<=500,
    consent:value=>value
  };
  const phone=form.querySelector("[name=phone]");
  phone?.addEventListener("input",()=>{
    let digits=phone.value.replace(/\D/g,"").slice(0,12);
    if(digits&&!digits.startsWith("380"))digits="380"+digits.slice(-9);
    if(digits.length<3)phone.value=digits?`+${digits}`:"";
    else if(digits.length<=5)phone.value=`+${digits.slice(0,3)} (${digits.slice(3)}`;
    else if(digits.length<=8)phone.value=`+${digits.slice(0,3)} (${digits.slice(3,5)}) ${digits.slice(5)}`;
    else if(digits.length<=10)phone.value=`+${digits.slice(0,3)} (${digits.slice(3,5)}) ${digits.slice(5,8)}-${digits.slice(8)}`;
    else phone.value=`+${digits.slice(0,3)} (${digits.slice(3,5)}) ${digits.slice(5,8)}-${digits.slice(8,10)}-${digits.slice(10)}`;
  });
  const message=form.querySelector("[name=message]");
  message?.addEventListener("input",()=>document.querySelector("[data-message-count]").textContent=`${message.value.length}/500`);
  function validateField(input){
    const key=input.name;const value=key==="consent"?input.checked:input.value.trim();const valid=rules[key](value);
    input.setAttribute("aria-invalid",String(!valid));
    const error=document.querySelector(`[data-error="${key}"]`);
    if(error)error.textContent=valid?"":{name:"Введіть 2–50 літер.",email:"Введіть коректний email.",phone:"Введіть номер у форматі +380 (XX) XXX-XX-XX.",message:"Повідомлення має містити 10–500 символів.",consent:"Потрібна ваша згода."}[key];
    return valid;
  }
  form.querySelectorAll("[data-field]").forEach(input=>{
    input.addEventListener("blur",()=>validateField(input));
  });
  form.addEventListener("submit",e=>{
    e.preventDefault();
    const inputs=[...form.querySelectorAll("[data-field]")];
    const invalid=inputs.filter(input=>!validateField(input));
    if(invalid.length){invalid[0].focus();return;}
    const button=form.querySelector("[type=submit]");
    button.disabled=true;
    button.textContent="Надсилання…";
    setTimeout(()=>{
      button.disabled=false;
      button.textContent="Надіслати";
      const dialog=document.querySelector("[data-success-dialog]");
      dialog.showModal();
      form.reset();
      document.querySelector("[data-message-count]").textContent="0/500";
    },700);
  });
}
