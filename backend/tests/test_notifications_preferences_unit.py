"""Local checks: no database or delivery provider required."""
import sys
from pathlib import Path
import unittest
import asyncio
from pydantic import ValidationError
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from notifications import NotificationPreferencesCreate, NotificationPreferencesUpdate, push_service, whatsapp_service

class ReminderPreferencesTests(unittest.TestCase):
    def test_opt_in_default(self):
        prefs = NotificationPreferencesCreate(user_id='test')
        self.assertFalse(prefs.journey_reminders_enabled)
        self.assertFalse(prefs.push_enabled)
        self.assertEqual(prefs.journey_reminder_time, '08:00')
    def test_partial_update(self):
        self.assertEqual(NotificationPreferencesUpdate(journey_reminders_enabled=True, journey_reminder_time='22:15').model_dump(exclude_none=True), {'journey_reminders_enabled': True,'journey_reminder_time':'22:15'})
    def test_time_validation(self):
        for value in ['24:00','8:00','09:60','', '08:00\n']:
            with self.subTest(value=value):
                with self.assertRaises(ValidationError): NotificationPreferencesUpdate(journey_reminder_time=value)
    def test_disabled_providers(self):
        self.assertFalse(asyncio.run(push_service.send_push()))
        self.assertFalse(asyncio.run(whatsapp_service.send_whatsapp()))
    def test_owner_guard_and_test_delivery_fail_closed(self):
        import ast
        tree=ast.parse((Path(__file__).resolve().parents[1]/'server.py').read_text())
        names={'get_notification_preferences','update_notification_preferences','pause_notifications','resume_notifications','unsubscribe_push','send_test_notification'}
        for fn in tree.body:
            if isinstance(fn,ast.AsyncFunctionDef) and fn.name in names:
                self.assertIn('require_owner(request, user_id)',ast.unparse(fn));names.remove(fn.name)
                if fn.name=='send_test_notification':self.assertIn('status_code=503',ast.unparse(fn))
        self.assertFalse(names)
if __name__=='__main__': unittest.main()
