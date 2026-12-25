= A form is a conversation. The person writes something, you say politely what is missing, and only at the end you send it. Being rude means shouting “invalid!” before they have typed the first letter.
## Three ways, one new favourite
| Way | Where the form lives | Use it |
|---|---|---|
| **Signal Forms** | in a signal, with rules beside it | new code; stable since Angular 22 |
| Reactive forms | in `FormGroup` and `FormControl` objects | a lot of existing code |
| Template-driven | in the template, with `ngModel` | very small forms, older code |
You will meet all three at work. Start with the first and learn to read the second.
## Signal Forms
You begin with a signal that holds the data. `form()` puts fields and rules around it. `[formField]` connects a field with an input.
```ng Errors at the right moment
@Component({
  selector: 'app-root',
  imports: [FormField],
  template: `
    <form (submit)="$event.preventDefault(); send()">
      <label>Email <input [formField]="f.email"></label>
      @if (f.email().touched() && f.email().invalid()) {
        <p class="error">{{ f.email().errors()[0].message }}</p>
      }
      <label>Guests <input type="number" [formField]="f.guests"></label>
      @if (f.guests().touched() && f.guests().invalid()) {
        <p class="error">{{ f.guests().errors()[0].message }}</p>
      }
      <button [disabled]="f().invalid()">Book</button>
    </form>
    <p>{{ sent() }}</p>
  `,
})
export class App {
  booking = signal({ email: '', guests: 2 });
  f = form(this.booking, p => {
    required(p.email, { message: 'We need your email.' });
    email(p.email, { message: 'That is not an email address.' });
    min(p.guests, 1, { message: 'At least one guest.' });
    max(p.guests, 8, { message: 'We have tables for up to 8.' });
  });
  sent = signal('');
  send() { this.sent.set(`Booked for ${this.booking().guests}`); }
}
```
- `f.email` is the **field**. `f.email()` is its **state**: `value()`, `valid()`, `errors()`, `touched()`, `dirty()`.
- `f()` is the state of the whole form. It is valid when every field is.
- The rules stand in one place, not spread over the template.
## touched, dirty, valid
@demo fields
| State | True when |
|---|---|
| `touched` | the person has been in the field and left it |
| `dirty` | the person has changed the value |
| `valid` / `invalid` | all rules are met, or not |
| `pending` | a check with the server is still running |
> Show an error when the field is invalid **and** touched. Not before.
## Your own rule, and rules between fields
A rule is a function. It returns an error or nothing. `valueOf` reads another field.
```ng The second password must be the same
@Component({
  selector: 'app-root',
  imports: [FormField],
  template: `
    <label>Password <input type="password" [formField]="f.password"></label>
    <label>Again <input type="password" [formField]="f.again"></label>
    @for (e of f.again().errors(); track e.kind) { <p class="error">{{ e.message }}</p> }
  `,
})
export class App {
  f = form(signal({ password: '', again: '' }), p => {
    minLength(p.password, 8);
    validate(p.again, ({ value, valueOf }) =>
      value() === valueOf(p.password) ? undefined : { kind: 'same', message: 'The two are not the same.' });
  });
}
```
`validateHttp` asks a server, for example “is this name taken?”. It waits until the simple rules are met. `disabled`, `hidden` and `readonly` make a field depend on others.
## Send it
`submit(form, action)` marks all fields as touched, so all messages appear. If everything is fine, it runs your action. The action may return errors from the server, and they show up at the right field. While it runs, a second submit does nothing.
```ng The server says no
@Component({
  selector: 'app-root',
  imports: [FormField],
  template: `
    <form (submit)="$event.preventDefault(); save()">
      <label>User name <input [formField]="f.name"></label>
      @if (f.name().touched()) { @for (e of f.name().errors(); track e.kind) { <p class="error">{{ e.message }}</p> } }
      <button>Save</button>
    </form>
  `,
})
export class App {
  f = form(signal({ name: '' }), p => { required(p.name, { message: 'Choose a name.' }); });
  save() {
    submit(this.f, async f => {
      await new Promise(r => setTimeout(r, 300));
      if (f.name().value() === 'asha') return { kind: 'taken', message: 'That name is taken.', fieldTree: f.name };
      console.log('saved', f().value());
      return undefined;
    });
  }
}
```
Press **Save** with an empty field, then with `asha`, then with another name.
! Checks in the browser help the person. They don't protect you: anyone can send a request without your form. The server checks everything again.
## Reactive forms, to read older code
```ng The same idea with FormGroup
@Component({
  selector: 'app-root',
  imports: [ReactiveFormsModule],
  template: `
    <form [formGroup]="f" (ngSubmit)="send()">
      <label>Email <input formControlName="email"></label>
      @if (f.controls.email.touched && f.controls.email.hasError('required')) { <p class="error">We need your email.</p> }
      <button [disabled]="f.invalid">Book</button>
    </form>
  `,
})
export class App {
  private fb = inject(NonNullableFormBuilder);
  f = this.fb.group({ email: ['', [Validators.required, Validators.email]] });
  send() { console.log(this.f.getRawValue()); }
}
```
`FormControl` is one field, `FormGroup` a group with names, `FormArray` a list that can grow. `valueChanges` is a stream of all changes. `f.value` leaves out disabled fields, `getRawValue()` includes them.
A control of your own, such as a star rating, connects to these forms with the interface `ControlValueAccessor`: Angular writes a value in, and you report changes out. For Signal Forms it is simpler: your component needs a `value = model(…)`.
```task f1 | A sign-up form. The name is required (`Name is missing`). The age must be at least 18 (`Too young`). Show each error only after the field was touched. The button is disabled while something is wrong.
hint: form(this.data, p => { required(p.name, { message: … }); min(p.age, 18, { message: … }); })
test: ok($('button').disabled, 'With an empty name the button should be disabled.'); eq($$('.error').length, 0, 'Errors before anybody touched a field')
test: await blur('#name'); eq(texts('.error'), ['Name is missing'], 'After leaving the empty name'); await type('#age', '15'); await blur('#age'); eq(texts('.error'), ['Name is missing', 'Too young'], 'After entering the age 15')
test: await type('#name', 'Asha'); await type('#age', '18'); eq($$('.error').length, 0, 'Errors with Asha, 18'); ok(!$('button').disabled, 'With Asha, 18 the button should work.')
start:
@Component({
  selector: 'app-root',
  imports: [FormField],
  template: `
    <label>Name <input id="name"></label>
    <label>Age <input id="age" type="number"></label>
    <button>Sign up</button>
  `,
})
export class App {
  data = signal({ name: '', age: 20 });
}
sol:
@Component({
  selector: 'app-root',
  imports: [FormField],
  template: `
    <label>Name <input id="name" [formField]="f.name"></label>
    @if (f.name().touched() && f.name().invalid()) { <p class="error">{{ f.name().errors()[0].message }}</p> }
    <label>Age <input id="age" type="number" [formField]="f.age"></label>
    @if (f.age().touched() && f.age().invalid()) { <p class="error">{{ f.age().errors()[0].message }}</p> }
    <button [disabled]="f().invalid()">Sign up</button>
  `,
})
export class App {
  data = signal({ name: '', age: 20 });
  f = form(this.data, p => {
    required(p.name, { message: 'Name is missing' });
    min(p.age, 18, { message: 'Too young' });
  });
}
```
```task f2 | Add the rule: the end must not be before the start. The error `Ends too early` belongs to the field `to`.
hint: validate(p.to, ({ value, valueOf }) => …) returns undefined when all is well.
test: eq($$('.error').length, 0, 'Errors for 9 to 17'); await type('#to', '8'); eq(texts('.error'), ['Ends too early'], 'For 9 to 8'); await type('#from', '7'); eq($$('.error').length, 0, 'Errors for 7 to 8'); await type('#from', '8'); eq($$('.error').length, 0, 'Errors for 8 to 8')
start:
@Component({
  selector: 'app-root',
  imports: [FormField],
  template: `
    <label>From <input id="from" type="number" [formField]="f.from"></label>
    <label>To <input id="to" type="number" [formField]="f.to"></label>
    @for (e of f.to().errors(); track e.kind) { <p class="error">{{ e.message }}</p> }
  `,
})
export class App {
  f = form(signal({ from: 9, to: 17 }));
}
sol:
@Component({
  selector: 'app-root',
  imports: [FormField],
  template: `
    <label>From <input id="from" type="number" [formField]="f.from"></label>
    <label>To <input id="to" type="number" [formField]="f.to"></label>
    @for (e of f.to().errors(); track e.kind) { <p class="error">{{ e.message }}</p> }
  `,
})
export class App {
  f = form(signal({ from: 9, to: 17 }), p => {
    validate(p.to, ({ value, valueOf }) =>
      value() < valueOf(p.from) ? { kind: 'order', message: 'Ends too early' } : undefined);
  });
}
```
```quiz Somebody clicks into an empty required field and leaves it. Which states are true?
* touched and invalid | They were there, changed nothing, and the field is still empty.
- dirty and invalid | Dirty means the value was changed. It wasn't.
- only invalid | Leaving the field makes it touched.
```
?* What is the difference between reactive and template-driven forms?
Reactive forms are defined in the class, are typed and easy to test. Template-driven forms are defined in the template with `ngModel` and suit very small forms. New code can use Signal Forms, which keep the data in a signal.
?* What are Signal Forms?
A forms API built on signals, stable since Angular 22. Your data is a signal, `form()` adds fields and rules, and `[formField]` connects the inputs.
?* What do touched, dirty and pristine mean?
Touched: the person visited the field and left it. Dirty: they changed the value. Pristine is the opposite of dirty.
? How do you write a rule that compares two fields?
In Signal Forms, `validate` on one field and `valueOf` for the other. In reactive forms, a validator on the group.
? What is an async validator?
A rule that asks a server. It runs after the simple rules are met, the field is `pending` meanwhile, and you should wait for a pause in typing.
? How do you show errors from the server at the right field?
Return them from the action in `submit` with the field they belong to. In reactive forms, `control.setErrors({ taken: true })`.
? What is a `ControlValueAccessor`?
The bridge between a custom control and reactive or template-driven forms: `writeValue`, `registerOnChange`, `registerOnTouched` and `setDisabledState`.
?+ How would you build a form where people can add rows?
In Signal Forms, an array in the data signal: add with `update`, and rules for each row with `applyEach`. In reactive forms, a `FormArray`.
?+ Should the submit button be disabled while the form is invalid?
It is common, but it leaves people guessing. Many teams keep the button active, show all errors on submit and jump to the first one. That is also better for screen readers.
