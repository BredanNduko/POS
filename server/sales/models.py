from django.db import models
from inventory.models import Item


class Customer(models.Model):
    name = models.CharField(max_length=200)
    phone = models.CharField(max_length=50, blank=True, null=True)

    def __str__(self):
        return self.name


class Sale(models.Model):
    PAYMENT_TYPES = (
        ('CASH', 'Cash'),
        ('CREDIT', 'Credit'),
    )

    date = models.DateTimeField(auto_now_add=True)
    total = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total_profit = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    payment_type = models.CharField(max_length=20, choices=PAYMENT_TYPES)
    customer = models.ForeignKey(Customer, on_delete=models.SET_NULL, null=True, blank=True)

    def __str__(self):
        return f"Sale #{self.id} - {self.total} ({self.payment_type})"


class SaleItem(models.Model):
    sale = models.ForeignKey(Sale, on_delete=models.CASCADE, related_name='items')
    item = models.ForeignKey(Item, on_delete=models.PROTECT)
    quantity = models.PositiveIntegerField()
    price = models.DecimalField(max_digits=10, decimal_places=2)
    cost_price = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    def __str__(self):
        return f"{self.item.name} x {self.quantity}"


class Credit(models.Model):
    customer = models.ForeignKey(Customer, on_delete=models.CASCADE)
    sale = models.ForeignKey(Sale, on_delete=models.CASCADE)
    amount_owed = models.DecimalField(max_digits=10, decimal_places=2)
    amount_paid = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    cleared = models.BooleanField(default=False)

    @property
    def balance(self):
        return self.amount_owed - self.amount_paid

    def update_payment(self, payment_amount):
        """Apply a payment and update status"""
        self.amount_paid += payment_amount
        if self.amount_paid >= self.amount_owed:
            self.cleared = True
        self.save()

    def __str__(self):
        status = "Cleared" if self.cleared else f"Balance: {self.balance}"
        return f"{self.customer.name} owes {self.amount_owed} ({status})"


class CreditPayment(models.Model):
    credit = models.ForeignKey(Credit, on_delete=models.CASCADE, related_name='payments')
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    date = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Payment {self.amount} for {self.credit.customer.name} on {self.date:%Y-%m-%d}"
